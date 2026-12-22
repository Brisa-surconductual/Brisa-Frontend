import {CRONOGRAMA} from '../../../../shared/utils/constans'
import {apiClient} from '../../../../shared/utils/apiClient';
import { toApiError } from '@/shared/utils/apiError.js';

export const getAdministrativeBreak = async () => {
    try {
        const {data}  = await apiClient.get(`${CRONOGRAMA}/obtener-pausas-administrativas`);
        return data;
    } catch (error) {
        throw toApiError(error);
    }
}