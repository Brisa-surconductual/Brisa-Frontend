import { useEffect, useState } from 'react';

import { activateNotificationMessage } from '../../../api/activateNotificationMessage.js';
import { createNotificationMessage } from '../../../api/createNotificationMessage.js';
import { deactivateNotificationMessage } from '../../../api/deactivateNotificationMessage.js';
import { listNotificationMessages } from '../../../api/listNotificationMessages.js';
import { updateNotificationMessage } from '../../../api/updateNotificationMessage.js';
import { PAGE_SIZE } from '../../../types/notificationMessages.js';

const INITIAL_QUERY = Object.freeze({ type: '', state: '', offset: 0, run: 0 });

export function useMessageBank() {
  const [query, setQuery] = useState(INITIAL_QUERY);
  const [list, setList] = useState({
    items: [],
    total: 0,
    isLoading: true,
    loadError: null,
  });
  // `null` cerrado; `{ message: null }` alta; `{ message }` edición.
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [actionError, setActionError] = useState(null);
  const [pendingDeactivation, setPendingDeactivation] = useState(null);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    const controller = new AbortController();

    listNotificationMessages({ ...query, signal: controller.signal }).then(
      ({ items, total }) => {
        if (controller.signal.aborted) return;
        // La página quedó vacía (p. ej. tras desactivar): se retrocede.
        if (items.length === 0 && query.offset > 0) {
          setQuery({ ...query, offset: query.offset - PAGE_SIZE });
          return;
        }
        setList({ items, total, isLoading: false, loadError: null });
      },
      (loadError) => {
        if (controller.signal.aborted) return;
        setList({ items: [], total: 0, isLoading: false, loadError });
      },
    );

    return () => controller.abort();
  }, [query]);

  const load = (changes) => {
    setList((current) => ({ ...current, isLoading: true, loadError: null }));
    setActionError(null);
    setQuery((current) => ({ ...current, ...changes, run: current.run + 1 }));
  };

  const openForm = (message) => {
    setForm({ message });
    setFormError(null);
    setNotice('');
  };

  const save = async (values) => {
    setSaving(true);
    setFormError(null);
    try {
      if (form.message) {
        await updateNotificationMessage(form.message.id, values);
      } else {
        await createNotificationMessage(values);
      }
      setForm(null);
      setNotice('Mensaje guardado.');
      load();
      return true;
    } catch (error) {
      // El formulario sigue abierto con lo escrito.
      setFormError(error);
      return false;
    } finally {
      setSaving(false);
    }
  };

  const changeState = async (message, action) => {
    setBusyId(message.id);
    setActionError(null);
    setNotice('');
    try {
      await action(message.id);
      load();
      return true;
    } catch (error) {
      setActionError({ id: message.id, error });
      return false;
    } finally {
      setBusyId(null);
    }
  };

  return {
    ...list,
    filters: { type: query.type, state: query.state },
    offset: query.offset,
    form,
    saving,
    formError,
    busyId,
    actionError,
    pendingDeactivation,
    notice,
    setFilter: (name, value) => load({ [name]: value, offset: 0 }),
    goTo: (offset) => load({ offset }),
    retry: () => load(),
    create: () => openForm(null),
    edit: openForm,
    closeForm: () => setForm(null),
    save,
    activate: (message) => changeState(message, activateNotificationMessage),
    askDeactivation: setPendingDeactivation,
    cancelDeactivation: () => setPendingDeactivation(null),
    confirmDeactivation: () => {
      setPendingDeactivation(null);
      return changeState(pendingDeactivation, deactivateNotificationMessage);
    },
  };
}
