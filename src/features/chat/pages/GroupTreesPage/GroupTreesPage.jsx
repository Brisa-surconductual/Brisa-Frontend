import { ChatAdminHeader } from '../../components/ChatAdminHeader/index.js';
import { ChatSectionTabs } from '../../components/ChatSectionTabs/index.js';

import { CreateGroupFlowForm } from './components/CreateGroupFlowForm/index.js';
import { GroupFlowList } from './components/GroupFlowList/index.js';
import { useGroupTreesPage } from './hooks/useGroupTreesPage.js';

/*
 * RF-25 · Gestión del árbol conversacional grupal: listar flujos y crear
 * borradores. Cada flujo es de una unidad temporal; la unidad elegida filtra
 * el listado y es la del flujo nuevo.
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

        <CreateGroupFlowForm
          unidades={page.unidades}
          unidadesError={page.unidadesError}
          idUnidad={page.idUnidad}
          unidadError={page.unidadError}
          borrador={page.borrador}
          onChangeUnidad={page.changeUnidad}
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
          idUnidad={page.idUnidad}
          estado={page.estado}
          estadoOptions={page.estadoOptions}
          page={page.page}
          onChangeEstado={page.changeEstado}
          onChangePage={page.changePage}
          onRetry={page.retry}
        />
      </div>
    </div>
  );
}
