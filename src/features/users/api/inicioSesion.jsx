import {USUARIOS} from '../../../shared/utils/constans.jsx';
import {apiClient} from '../../../shared/utils/apiClient.jsx';

export const iniciarSesion = async ({ email, password, captchaToken }) => {
    const { data } = await apiClient.post(`${USUARIOS}/iniciar-sesion`, {
        correoElectronico: email.trim(),
        contrasena: password,
        ...(captchaToken ? { captchaToken } : {}),
    });
        if (data.csrfToken) {
        localStorage.setItem('csrfToken', data.csrfToken);
    }
    
    return data;
};
