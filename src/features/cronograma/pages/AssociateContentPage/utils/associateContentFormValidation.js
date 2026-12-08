export function validateAssociateContentForm(form) {
  return form.contentId ? {} : { contentId: 'Selecciona un contenido.' };
}

export function hasAssociateContentFormErrors(errors) {
  return Object.keys(errors).length > 0;
}
