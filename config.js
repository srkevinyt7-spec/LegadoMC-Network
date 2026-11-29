'use strict';

/**
 * Configuración pública del bot de LegadoMC Network.
 * Los tokens, claves de IA y demás credenciales deben permanecer únicamente
 * en Secrets/variables de entorno, nunca en este archivo.
 */
module.exports = Object.freeze({
    activity: Object.freeze({
        name: 'LegadoMC Network',
        status: 'online'
    }),
    branding: Object.freeze({
        name: 'LegadoMC Network',
        primaryColor: '#FFD700',
        securityColor: '#000000'
    })
});
