import { USUARIOS } from '../../../../shared/utils/constans';
import { apiClient } from '../../../../shared/utils/apiClient';
import { toApiError } from '@/shared/utils/apiError.js';

export const searchStudents = async (searchTerm) => {
    try {
        const { data } = await apiClient.get(`${USUARIOS}/buscar`, {
            params: {
                q: searchTerm,
            },
        });

        return data;
    } catch (error) {
        throw toApiError(error);
    }
};