// Sesiones de pestaña (sessionStorage): se cierran al cerrar el navegador.
const A = 'nubecomun.session.admin', D = 'nubecomun.session.donor';
export const isAdmin = () => sessionStorage.getItem(A) === '1';
export const loginAdmin = () => sessionStorage.setItem(A, '1');
export const logoutAdmin = () => sessionStorage.removeItem(A);
export const donorSession = () => sessionStorage.getItem(D);
export const loginDonor = (id) => sessionStorage.setItem(D, id);
export const logoutDonor = () => sessionStorage.removeItem(D);
