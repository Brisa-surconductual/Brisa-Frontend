import {CRONOGRAMA} from '../../../../shared/utils/constans'
import {apiClient} from '../../../../shared/utils/apiClient';
import { toApiError } from '@/shared/utils/apiError.js';


export const crearCronograma = async (cronograma) => {
    try {
        const { data } = await apiClient.post(`${CRONOGRAMA}/crear-cronograma`, cronograma);
        return data;
    } catch (error) {
        throw toApiError(error);
    }
}