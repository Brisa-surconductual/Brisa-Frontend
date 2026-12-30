import { USUARIOS } from '../../../shared/utils/constans.jsx';
import {apiClient} from '../../../shared/utils/apiClient.jsx';
import { toApiError } from '../../../shared/utils/apiError.js';


export const obtenerConsentimiento = async () => {
    try {
        const { data } = await apiClient.get(`${USUARIOS}/consetimeinto-vigente`);
        return data;
    } catch (error) {
        throw toApiError(error);
    }
}
