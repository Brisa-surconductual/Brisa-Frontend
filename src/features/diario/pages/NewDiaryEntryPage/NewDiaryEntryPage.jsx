import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';

import { Button } from '@/shared/components/ui/Button/index.js';
import {
  LoadingRegion,
  SkeletonCard,
} from '@/shared/components/ui/Skeleton/index.js';

import { CravingScale } from './components/CravingScale.jsx';
import { EmotionChips } from './components/EmotionChips.jsx';
import { EntrySaved } from './components/EntrySaved.jsx';
import { EntryTextArea } from './components/EntryTextArea.jsx';
import { ErrorNotice } from './components/ErrorNotice.jsx';
import { GuiasOpcionales } from './components/GuiasOpcionales.jsx';
import { useGuiasOpcionales } from './hooks/useGuiasOpcionales.js';
import { useNewDiaryEntryPage } from './hooks/useNewDiaryEntryPage.js';

export function NewDiaryEntryPage() {
  const page = useNewDiaryEntryPage();
  // RF-41: va aparte del formulario; si falla, la entrada se escribe igual.
  const guias = useGuiasOpcionales();
  const { carga, errores, errorEnvio } = page;

  return (
    <section
      aria-labelledby="diario-titulo"
      className="mx-auto flex w-full max-w-[640px] flex-col gap-[var(--space-5)]"
    >
      {/* También sin consentimiento vigente: el historial se puede leer (RF-52). */}
      <Link
        to="/app/estudiante/diario"
        className="inline-flex min-h-[44px] items-center gap-[var(--space-2)] self-start font-semibold text-[var(--brand-700)] no-underline hover:underline"
      >
        <ArrowLeft size={18} strokeWidth={1.8} aria-hidden="true" />
        Mi diario
      </Link>

      <h1
        id="diario-titulo"
        className="m-0 text-[length:var(--font-size-2xl)] font-bold text-[var(--text-primary)]"
      >
        Nueva entrada
      </h1>

      <LoadingRegion
        loading={carga.estado === 'cargando'}
        label="Cargando el diario"
        skeleton={<SkeletonCard height={320} />}
      >
        {carga.estado === 'error' && (
          <ErrorNotice
            error={carga.error}
            accion={carga.accion}
            onRetry={page.reintentarCarga}
          />
        )}

        {carga.estado === 'listo' && page.guardada && (
          <EntrySaved
            fechaHoraRegistro={page.guardada.fechaHoraRegistro}
            onOtra={page.escribirOtra}
            onInicio={page.irAlInicio}
          />
        )}

        {carga.estado === 'listo' && !page.guardada && (
          <form
            onSubmit={page.enviar}
            noValidate
            className="flex flex-col gap-[var(--space-5)]"
          >
            {guias.length > 0 && (
              <GuiasOpcionales
                guias={guias}
                abiertoAlInicio={page.texto === ''}
              />
            )}

            <EntryTextArea
              texto={page.texto}
              palabras={page.palabras}
              limite={page.limite}
              pegadoRechazado={page.pegadoRechazado}
              error={errores.texto}
              onChange={page.cambiarTexto}
            />

            <EmotionChips
              estados={carga.estados}
              valor={page.codigoEstado}
              error={errores.estado}
              onChange={page.seleccionarEstado}
            />

            <CravingScale
              nivel={page.nivel}
              noSeguro={page.noSeguro}
              error={errores.deseo}
              onNivel={page.seleccionarNivel}
              onNoSeguro={page.alternarNoSeguro}
            />

            {errorEnvio && (
              <ErrorNotice
                conFoco
                error={errorEnvio.error}
                accion={errorEnvio.accion}
                onRetry={page.enviar}
              />
            )}

            <Button
              type="submit"
              size="large"
              fullWidth
              loading={page.enviando}
              loadingText="Guardando…"
              disabled={page.enviando}
            >
              Guardar entrada
            </Button>

            <p className="m-0 text-center text-[length:var(--font-size-xs)] text-[var(--text-muted)]">
              Una vez guardada, la entrada no podrá editarse ni eliminarse.
            </p>
          </form>
        )}
      </LoadingRegion>
    </section>
  );
}
