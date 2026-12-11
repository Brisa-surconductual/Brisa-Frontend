import { ChatAdminHeader } from '../../components/ChatAdminHeader/index.js';
import { ChatSectionTabs } from '../../components/ChatSectionTabs/index.js';
import { buscarUnidad } from '../../services/unidadesAdmin.js';

import { CreateGroupFlowForm } from './components/CreateGroupFlowForm/index.js';
import { GroupFlowFilters } from './components/GroupFlowFilters/index.js';
import { GroupFlowList } from './components/GroupFlowList/index.js';
import { useGroupTreesPage } from './hooks/useGroupTreesPage.js';

/*
 * RF-25 · Gestión del árbol conversacional grupal: listar flujos y crear
 * borradores. Cada flujo es de una unidad temporal; los filtros
 * buscan entre las unidades y, si dejan una sola, es la del flujo nuevo.
 */
export function GroupTreesPage() {
  const page = useGroupTreesPage();

  return (
    <div className="bg-[var(--surface-bg)]">
      <ChatSectionTabs />

      <div className="mx-auto flex w-full max-w-[1200px] flex-col gap-[var(--space-6)] px-[var(--space-4)] py-[var(--space-6)] md:px-[var(--space-7)] md:py-[var(--space-8)]">
        <ChatAdminHeader
          title="Árbol conversacional grupal"
          description="Cada unidad temporal tiene su propio flujo de conversación."
        />

        <GroupFlowFilters
          filtros={page.filtros}
          opciones={page.opciones}
          estado={page.estado}
          estadoOptions={page.estadoOptions}
          cargandoUnidades={page.unidades === null}
          unidadesError={page.unidadesError}
          sinUnidades={page.sinUnidades}
          hayFiltros={page.hayFiltros}
          total={page.status === 'ready' ? page.listado.total : null}
          onChangeEstado={page.changeEstado}
          onChangeFiltros={page.changeFiltros}
          onClear={page.clearFiltros}
        />

        <CreateGroupFlowForm
          unidad={buscarUnidad(page.unidades, page.idUnidad)}
          unidadError={page.unidadError}
          borrador={page.borrador}
          nombre={page.nombre}
          nombreError={page.nombreError}
          creation={page.creation}
          onChangeNombre={page.changeNombre}
          onSubmit={page.createFlow}
        />

        <GroupFlowList
          status={page.status}
          listado={page.listado}
          loadError={page.loadError}
          unidades={page.unidades}
          hayFiltros={page.hayFiltros}
          onChangePage={page.changePage}
          onRetry={page.retry}
        />
      </div>
    </div>
  );
}
