/*
 * conta-config.js — em que projeto do Firebase moram as contas da Igoteca.
 *
 * É a configuração pública do aplicativo web, a que o console do Firebase mostra em "Seus apps": ela só diz onde bater, e quem
 * decide o que cada pessoa lê são as regras (firestore.rules). Chave privada ou de conta de serviço nunca entra aqui.
 *
 * Com `window.IGOTECA_CONTA = null`, a Igoteca funciona sem conta e nem fala dela.
 */
window.IGOTECA_CONTA = {
  config: {
    apiKey: 'AIzaSyAW-ccBCpi68RwMW3-sLXVQcthSnYx05dc',
    authDomain: 'igoteca.firebaseapp.com',
    projectId: 'igoteca',
    appId: '1:1015250990671:web:a53f836cc73d26dcac1c3a',
  },
};
