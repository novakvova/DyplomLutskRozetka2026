// Шапка слухає цю подію й оновлює лічильник кошика.
export const cartChanged = () => window.dispatchEvent(new Event('hopely:cart'))
