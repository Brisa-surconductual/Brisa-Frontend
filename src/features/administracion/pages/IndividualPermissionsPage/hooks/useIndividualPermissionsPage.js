import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';

import { toApiError } from '@/shared/utils/apiError.js';

import { getAccessMode } from '../../../api/accessModeApi.js';
import {
  grantPermission,
  listBeneficiaries,
  listPermissions,
  revokePermission,
} from '../../../data/individualPermissionSource.js';
import { normalizeParticipantCode } from '../../../services/chatTraceabilityIds.js';
import {
  readGrantError,
  readPermissionErrorMessage,
  toGrantRequest,
  validatePermissionForm,
} from '../../../services/individualPermission.js';
import { getTomorrowInBogota } from '../../../utils/tomorrowInBogota.js';

const EMPTY_FORM = Object.freeze({
  beneficiaryId: '',
  scope: '',
  endDate: '',
});
// Máximo del backend: cubre los permisos vigentes de un participante.
const PAGE = Object.freeze({ offset: 0, limit: 100 });

async function loadList(code) {
  const page = await listPermissions(code, PAGE);
  return page === null
    ? { code, status: 'unknown' }
    : { code, status: 'ready', ...page };
}

export function useIndividualPermissionsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const code = normalizeParticipantCode(searchParams.get('codigo'));

  const [codeDraft, setCodeDraft] = useState(code ?? '');
  const [codeError, setCodeError] = useState('');
  const [result, setResult] = useState(null);
  const [version, setVersion] = useState(0);
  const [mode, setMode] = useState(null);
  const [beneficiaries, setBeneficiaries] = useState([]);
  const [beneficiariesError, setBeneficiariesError] = useState('');
  const [form, setForm] = useState(EMPTY_FORM);
  const [formErrors, setFormErrors] = useState({});
  const [formMessage, setFormMessage] = useState('');
  const [notice, setNotice] = useState('');
  const [revoking, setRevoking] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    // Sin la modalidad solo se omite el aviso informativo.
    getAccessMode().then(
      (accessMode) => active && setMode(accessMode.mode),
      () => {},
    );
    listBeneficiaries().then(
      (page) => active && setBeneficiaries(page.beneficiaries),
      (error) =>
        active && setBeneficiariesError(readPermissionErrorMessage(error)),
    );
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!code) return undefined;
    let active = true;
    loadList(code).then(
      (next) => active && setResult(next),
      (error) =>
        active &&
        setResult({ code, status: 'error', error: toApiError(error) }),
    );
    return () => {
      active = false;
    };
  }, [code, version]);

  // Un resultado de otro código no se muestra mientras llega el actual.
  let list = { status: 'idle' };
  if (code) list = result?.code === code ? result : { status: 'loading' };

  const reload = () => setVersion((current) => current + 1);

  function search(event) {
    event.preventDefault();
    const next = normalizeParticipantCode(codeDraft);
    if (!next) {
      setCodeError('Escribe un código como P-1A2B3C4D.');
      return;
    }
    setCodeError('');
    setNotice('');
    setForm(EMPTY_FORM);
    setFormErrors({});
    setFormMessage('');
    setSearchParams({ codigo: next });
    if (next === code) reload();
  }

  function changeForm(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
    setFormErrors((current) => ({ ...current, [field]: undefined }));
  }

  async function grant(event) {
    event.preventDefault();
    const errors = validatePermissionForm(form, getTomorrowInBogota());
    setFormErrors(errors);
    setFormMessage('');
    setNotice('');
    if (Object.keys(errors).length > 0) return;

    setBusy(true);
    try {
      const response = await grantPermission(toGrantRequest(code, form));
      if (response.ok) {
        setForm(EMPTY_FORM);
        setNotice('Permiso otorgado.');
        reload();
      } else {
        const { field, message } = readGrantError(response);
        if (field) setFormErrors({ [field]: message });
        else setFormMessage(message);
      }
    } catch (error) {
      setFormMessage(readPermissionErrorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  async function confirmRevoke() {
    const permission = revoking;
    setRevoking(null);
    setNotice('');
    setBusy(true);
    try {
      const response = await revokePermission(permission.id);
      setNotice(
        response.ok
          ? 'Permiso revocado.'
          : readPermissionErrorMessage(response),
      );
    } catch (error) {
      setNotice(readPermissionErrorMessage(error));
    } finally {
      setBusy(false);
      reload();
    }
  }

  return {
    mode,
    code,
    codeDraft,
    codeError,
    changeCode: setCodeDraft,
    search,
    list,
    retry: reload,
    beneficiaries,
    beneficiariesError,
    form,
    formErrors,
    formMessage,
    changeForm,
    grant,
    notice,
    busy,
    revoking,
    requestRevoke: setRevoking,
    cancelRevoke: () => setRevoking(null),
    confirmRevoke,
    minEndDate: getTomorrowInBogota(),
  };
}
