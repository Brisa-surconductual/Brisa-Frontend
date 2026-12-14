import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  LifeBuoy,
  Plus,
  RefreshCw,
} from 'lucide-react';

import { Button } from '@/shared/components/ui/Button/index.js';
import { TextField } from '@/shared/components/ui/TextField/index.js';

import { BorradorExistenteNotice } from '../../components/BorradorExistenteNotice/index.js';
import { ChatAdminHeader } from '../../components/ChatAdminHeader/index.js';
import { ChatAdminNotice } from '../../components/ChatAdminNotice/index.js';
import { ChatSectionTabs } from '../../components/ChatSectionTabs/index.js';
import { FlowStatusBadge } from '../../components/FlowStatusBadge/index.js';
import { NOMBRE_FLUJO_MAX } from '../../types/estadoFlujo.js';
import { GUIA_FLUJO_SOS, SOS_ADMIN_PATH } from '../../types/sos.js';
import { formatDateTime } from '../../utils/formatDateTime.js';

import { useSosFlowsPage } from './hooks/useSosFlowsPage.js';

const TARJETA =
  'rounded-[var(--radius-xl)] border border-[var(--surface-border)] bg-[var(--surface-card)] p-[var(--space-5)]';
const TITULO =
  'm-0 text-[length:var(--font-size-lg)] font-extrabold text-[var(--text-primary)]';
const TEXTO =
  'm-0 text-[length:var(--font-size-sm)] text-[var(--text-secondary)]';

/*
 * RF-43 · Flujo del botón «Tengo ganas de vapear». Hay una sola versión
 * publicada; publicar un borrador reemplaza la anterior.
 */
export function SosFlowsPage() {
  const page = useSosFlowsPage();
  const saving = page.creation.status === 'saving';
  const bloqueado = Boolean(page.borrador);

  return (
    <div className="bg-[var(--surface-bg)]">
      <ChatSectionTabs />

      <div className="mx-auto flex w-full max-w-[1200px] flex-col gap-[var(--space-6)] px-[var(--space-4)] py-[var(--space-6)] md:px-[var(--space-7)] md:py-[var(--space-8)]">
        <ChatAdminHeader
          title="Flujo del botón SOS"
          description="La conversación que ve el estudiante al tocar «Tengo ganas de vapear»."
        />

        <section aria-labelledby="guia-sos" className={TARJETA}>
          <h2 id="guia-sos" className={TITULO}>
            Cómo armar el flujo
          </h2>
          <ol className={`${TEXTO} mt-[var(--space-3)] pl-[var(--space-5)]`}>
            {GUIA_FLUJO_SOS.map((paso) => (
              <li key={paso} className="mb-[var(--space-2)]">
                {paso}
              </li>
            ))}
          </ol>
        </section>

        <section
          aria-labelledby="crear-sos"
          className={`${TARJETA} flex flex-col gap-[var(--space-4)]`}
        >
          <h2 id="crear-sos" className={TITULO}>
            Nueva versión desde cero
          </h2>
          <p className={TEXTO}>
            Para partir de la versión publicada, ábrela y usa «Crear nueva
            versión».
          </p>

          <form
            noValidate
            className="flex flex-col gap-[var(--space-4)] md:flex-row md:items-start"
            onSubmit={(event) => {
              event.preventDefault();
              page.createFlow();
            }}
          >
            <TextField
              id="flujo-sos-nombre"
              label="Nombre del flujo"
              className="md:flex-1"
              value={page.nombre}
              maxLength={NOMBRE_FLUJO_MAX}
              required
              disabled={saving || bloqueado}
              error={page.nombreError}
              hint="Se crea como borrador."
              onChange={(event) => page.changeNombre(event.target.value)}
            />
            <Button
              type="submit"
              size="large"
              loading={saving}
              loadingText="Creando..."
              disabled={bloqueado}
              className="md:mt-[26px]"
            >
              <Plus size={20} strokeWidth={1.8} aria-hidden="true" />
              Crear flujo
            </Button>
          </form>

          {bloqueado && (
            <BorradorExistenteNotice
              base={SOS_ADMIN_PATH}
              idFlujo={page.borrador.id}
              nombre={page.borrador.nombre}
            />
          )}
          {page.creation.status === 'success' && (
            <ChatAdminNotice tone="success" icon={CheckCircle2} role="status">
              {page.creation.message}
            </ChatAdminNotice>
          )}
          {page.creation.status === 'error' && (
            <ChatAdminNotice
              tone="danger"
              role="alert"
              title="No se pudo crear el flujo"
            >
              {page.creation.message}
            </ChatAdminNotice>
          )}
        </section>

        <section
          aria-labelledby="flujos-sos"
          aria-busy={page.status === 'loading'}
          className="flex flex-col gap-[var(--space-4)]"
        >
          <h2 id="flujos-sos" className={TITULO}>
            Versiones
          </h2>

          {page.status === 'loading' && (
            <p role="status" className={TEXTO}>
              Consultando flujos...
            </p>
          )}

          {page.status === 'error' && (
            <>
              <ChatAdminNotice
                tone="danger"
                icon={AlertTriangle}
                role="alert"
                title="No se pudieron consultar los flujos"
              >
                {page.loadError}
              </ChatAdminNotice>
              <div>
                <Button variant="secondary" onClick={page.retry}>
                  <RefreshCw size={18} strokeWidth={1.8} aria-hidden="true" />
                  Reintentar
                </Button>
              </div>
            </>
          )}

          {page.status === 'ready' && page.flujos.length === 0 && (
            <ChatAdminNotice tone="neutral" icon={LifeBuoy}>
              Aún no hay un flujo SOS. Sin uno publicado, el botón no puede
              abrir el ejercicio.
            </ChatAdminNotice>
          )}

          {page.status === 'ready' && page.flujos.length > 0 && (
            <ul className="m-0 flex list-none flex-col gap-[var(--space-3)] p-0">
              {page.flujos.map((flujo) => (
                <li
                  key={flujo.id}
                  className={`${TARJETA} flex flex-col gap-[var(--space-2)]`}
                >
                  <div className="flex flex-wrap items-center gap-[var(--space-2)]">
                    <h3 className="m-0 min-w-0 text-[length:var(--font-size-md)] font-bold [overflow-wrap:anywhere] text-[var(--text-primary)]">
                      {flujo.nombre}
                    </h3>
                    <FlowStatusBadge estado={flujo.estado} />
                  </div>
                  <p className={TEXTO}>
                    Versión {flujo.version} ·{' '}
                    {formatDateTime(
                      flujo.fechaPublicacion ?? flujo.fechaCreacion,
                    )}
                  </p>
                  <Link
                    to={`${SOS_ADMIN_PATH}/${flujo.id}`}
                    className="inline-flex min-h-[44px] w-fit items-center gap-[var(--space-1)] text-[length:var(--font-size-sm)] font-bold text-[var(--brand-700)] no-underline hover:underline"
                  >
                    Ver árbol
                    <ArrowRight size={16} strokeWidth={2} aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
