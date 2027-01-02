import {USUARIOS} from '../../../shared/utils/constans.jsx';
import {apiClient} from '../../../shared/utils/apiClient.jsx';
import { toApiError } from '../../../shared/utils/apiError.js';

export const iniciarSesion = async ({ email, password, captchaToken }) => {
    let data;

    // Solo la petición: un fallo de localStorage no es un error del backend.
    try {
        ({ data } = await apiClient.post(`${USUARIOS}/iniciar-sesion`, {
            correoElectronico: email.trim(),
            contrasena: password,
            ...(captchaToken ? { captchaToken } : {}),
        }));
    } catch (error) {
        throw toApiError(error);
    }

    if (data.csrfToken) {
        localStorage.setItem('csrfToken', data.csrfToken);
    }
    
    return data;
};
