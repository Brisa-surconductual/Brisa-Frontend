import {CRONOGRAMA} from '../../../../shared/utils/constans'
import {apiClient} from '../../../../shared/utils/apiClient';
import { toApiError } from '@/shared/utils/apiError.js';

export const annularAdministrativeBreak = async (idUsuario, idPausa) => {
    try {
        const {data}  = await apiClient.patch(`${CRONOGRAMA}/usuarios/${idUsuario}/pausas-administrativas/${idPausa}/anular`);
        return data;
    } catch (error) {
        throw toApiError(error);
    }
}