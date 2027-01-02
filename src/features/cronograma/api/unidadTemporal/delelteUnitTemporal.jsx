import {CRONOGRAMA} from '../../../../shared/utils/constans'
import {apiClient} from '../../../../shared/utils/apiClient';
import { toApiError } from '@/shared/utils/apiError.js';


export const deleteUnitTemporal = async (idUnidadTemporal) => {
    try {
        const {data} = await apiClient.delete(`${CRONOGRAMA}/eliminar-unidad-temporal`, {
            data: { idUnidadTemporal }
        });
        return data;
    } catch (error) {
        throw toApiError(error);
    }
}