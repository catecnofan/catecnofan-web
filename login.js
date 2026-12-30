import { initializeApp, getApps } from "https://www.gstatic.com/firebasejs/12.13.0/firebase-app.js";
import { getAuth, signInWithEmailAndPassword, onAuthStateChanged, signOut, sendPasswordResetEmail } from "https://www.gstatic.com/firebasejs/12.13.0/firebase-auth.js";
import { getFirestore, collection, query, orderBy, limit, onSnapshot } from "https://www.gstatic.com/firebasejs/12.13.0/firebase-firestore.js";
 
const firebaseConfig = {
    apiKey: "AIzaSyBSCwLvlIi75UodLbqtDK2HUiagmydoL8w",
    authDomain: "catecnofan-web.firebaseapp.com",
    projectId: "catecnofan-web",
    storageBucket: "catecnofan-web.appspot.com",
    messagingSenderId: "670781631971",
    appId: "1:670781631971:web:7fa547d5392149c05304d6"
};
 
const app = getApps().find(a => a.name === "login") || initializeApp(firebaseConfig, "login");
const auth = getAuth(app);
const db = getFirestore(app);
 
const IDIOMAS = {
    es: { bunker:"Bunker", perfil:"Mi Perfil", config:"Configuración", salir:"Cerrar sesión", acceder:"ACCEDER", registrarse:"REGISTRARSE", emailPH:"Email", passPH:"Contraseña", sinNotif:"Sin notificaciones nuevas", haEscrito:"ha escrito un mensaje", notifTitulo:"Mensajes nuevos", marcarLeidas:"Marcar todo como leído" },
    en: { bunker:"Bunker", perfil:"My Profile", config:"Settings", salir:"Log out", acceder:"LOG IN", registrarse:"SIGN UP", emailPH:"Email", passPH:"Password", sinNotif:"No new notifications", haEscrito:"wrote a message", notifTitulo:"New messages", marcarLeidas:"Mark all as read" },
    pt: { bunker:"Bunker", perfil:"Meu Perfil", config:"Configurações", salir:"Sair", acceder:"ENTRAR", registrarse:"REGISTRAR", emailPH:"Email", passPH:"Senha", sinNotif:"Sem novas notificações", haEscrito:"escreveu uma mensagem", notifTitulo:"Novas mensagens", marcarLeidas:"Marcar tudo como lido" }
};
const TEXTOS_ACCESO = {
    es: { olvide:"¿Olvidaste tu contraseña?", tituloError:"No se pudo entrar", tituloRecuperar:"Recuperar contraseña",
        credenciales:"Email o contraseña incorrectos.", faltan:"Completá tu email y tu contraseña.",
        emailInvalido:"Revisá el email: no parece válido.", intentos:"Demasiados intentos. Esperá unos minutos y probá de nuevo.",
        red:"No hay conexión. Revisá tu internet y probá de nuevo.", deshabilitada:"Esta cuenta está deshabilitada. Escribinos a contacto@catecnofan.com.",
        generico:"No pudimos iniciar sesión. Probá de nuevo en unos minutos.",
        ayuda:"Te mandaremos un enlace al email de la cuenta para que elijas una contraseña nueva.",
        enviar:"Enviar enlace", enviando:"Enviando…", aceptar:"Aceptar", cancelar:"Cancelar", cerrar:"Cerrar",
        enviado:"Si ese email tiene una cuenta, te va a llegar un enlace para cambiar la contraseña. Revisá también la carpeta de spam.",
        errorEnvio:"No pudimos enviar el enlace. Probá de nuevo en unos minutos." },
    en: { olvide:"Forgot your password?", tituloError:"Couldn't log in", tituloRecuperar:"Reset password",
        credenciales:"Incorrect email or password.", faltan:"Enter your email and password.",
        emailInvalido:"Check your email: it doesn't look valid.", intentos:"Too many attempts. Wait a few minutes and try again.",
        red:"No connection. Check your internet and try again.", deshabilitada:"This account is disabled. Write to us at contacto@catecnofan.com.",
        generico:"We couldn't log you in. Try again in a few minutes.",
        ayuda:"We'll send a link to your account email so you can choose a new password.",
        enviar:"Send link", enviando:"Sending…", aceptar:"OK", cancelar:"Cancel", cerrar:"Close",
        enviado:"If that email has an account, you'll receive a link to change your password. Check your spam folder too.",
        errorEnvio:"We couldn't send the link. Try again in a few minutes." },
    pt: { olvide:"Esqueceu sua senha?", tituloError:"Não foi possível entrar", tituloRecuperar:"Recuperar senha",
        credenciales:"Email ou senha incorretos.", faltan:"Preencha seu email e sua senha.",
        emailInvalido:"Confira o email: ele não parece válido.", intentos:"Muitas tentativas. Aguarde alguns minutos e tente novamente.",
        red:"Sem conexão. Verifique sua internet e tente novamente.", deshabilitada:"Esta conta está desativada. Escreva para contacto@catecnofan.com.",
        generico:"Não conseguimos entrar. Tente novamente em alguns minutos.",
        ayuda:"Enviaremos um link para o email da conta para você escolher uma nova senha.",
        enviar:"Enviar link", enviando:"Enviando…", aceptar:"OK", cancelar:"Cancelar", cerrar:"Fechar",
        enviado:"Se esse email tiver uma conta, você vai receber um link para alterar a senha. Confira também a caixa de spam.",
        errorEnvio:"Não conseguimos enviar o link. Tente novamente em alguns minutos." }
};
const textosAcceso = () => TEXTOS_ACCESO[idiomaActual] || TEXTOS_ACCESO.es;

// Estilos inyectados desde acá para que no dependan de una copia vieja de login.css en caché.
const estiloAcceso = document.createElement("style");
estiloAcceso.textContent = `
#login-container .login-olvide {
    position: absolute; top: calc(100% + 5px); left: 8px; margin: 0; padding: 2px 7px; border-radius: 10px;
    width: auto; height: auto; background: rgba(0,0,0,.75); border: 0; box-shadow: none;
    color: #9fdfe8; font: 12px/1.3 Arial, sans-serif; text-transform: none; letter-spacing: 0;
    text-decoration: underline; white-space: nowrap; cursor: pointer; text-shadow: 0 1px 3px #000;
}
#login-container .login-olvide:hover, #login-container .login-olvide:focus-visible { color: #00e5ff; }`;
document.head.appendChild(estiloAcceso);
const BANDERAS = { es:"🇦🇷", en:"🇺🇸", pt:"🇧🇷" };
let idiomaActual = localStorage.getItem("ctf_idioma") || "es";
let t = IDIOMAS[idiomaActual];
let notifAbierto = false;
let langAbierto = false;
 
window.cambiarIdioma = (lang) => {
    idiomaActual = lang;
    t = IDIOMAS[lang];
    localStorage.setItem("ctf_idioma", lang);
    langAbierto = false;
    document.getElementById("lang-wrap")?.classList.remove("lang-open");
    renderContainer(auth.currentUser);
    // Traducir toda la página
    if (lang === 'es') {
        // Volver al original
        const restore = document.querySelector('.goog-te-banner-frame');
        if (restore) window.location.reload();
    } else {
        window.traducirPagina(lang);
    }
};
 
window.toggleNotif = (e) => {
    e.stopPropagation();
    notifAbierto = !notifAbierto;
    langAbierto = false;
    document.getElementById("notif-wrap")?.classList.toggle("notif-open", notifAbierto);
    document.getElementById("lang-wrap")?.classList.remove("lang-open");
    if (notifAbierto) renderNotifDropdown();
};
 
window.toggleLang = (e) => {
    e.stopPropagation();
    langAbierto = !langAbierto;
    notifAbierto = false;
    document.getElementById("lang-wrap")?.classList.toggle("lang-open", langAbierto);
    document.getElementById("notif-wrap")?.classList.remove("notif-open");
};
 
const SALAS = [
    { id:"ps4",     coleccion:"chat_general",     nombre:"PS4 / ShadPS4",           icono:"🎮" },
    { id:"switch",  coleccion:"chat_switch",       nombre:"Switch",                  icono:"🕹️" },
    { id:"ps3",     coleccion:"chat_ps3",          nombre:"PS3 / RPCS3",             icono:"📀" },
    { id:"xbox",    coleccion:"chat_xbox",         nombre:"Xbox 360 / Xenia",        icono:"🟩" },
    { id:"retro",   coleccion:"chat_retro",        nombre:"Retro / N64 / Dreamcast", icono:"👾" },
    { id:"general", coleccion:"chat_general_sala", nombre:"General",                 icono:"💬" }
];
 
let notificaciones = [];
 
function truncar(texto, max=45) { return texto.length > max ? texto.substring(0, max) + "..." : texto; }
 
function renderBadge() {
    const badge = document.getElementById("notif-badge");
    if (!badge) return;
    const c = notificaciones.length;
    badge.textContent = c > 9 ? "9+" : c;
    badge.style.display = c > 0 ? "flex" : "none";
}
 
function renderNotifDropdown() {
    const dd = document.getElementById("notif-dropdown");
    if (!dd) return;
    if (notificaciones.length === 0) {
        dd.innerHTML = `<div class="notif-header">${t.notifTitulo}</div><div class="notif-empty">${t.sinNotif}</div>`;
        return;
    }
    let html = `<div class="notif-header">${t.notifTitulo}<span class="notif-marcar" onclick="marcarTodasLeidas()">${t.marcarLeidas}</span></div>`;
    notificaciones.forEach(n => {
        html += `
            <a href="chat.html?sala=${n.salaId}" class="notif-item" onclick="marcarSalaLeida('${n.salaId}')">
                <div class="notif-sala-icon">${n.salaIcono}</div>
                <div class="notif-body">
                    <div class="notif-meta"><b>${n.usuario}</b> en ${n.salaNombre}</div>
                    <div class="notif-texto">${truncar(n.texto)}</div>
                    <div class="notif-accion">${t.haEscrito}</div>
                </div>
            </a>`;
    });
    dd.innerHTML = html;
}
 
window.marcarTodasLeidas = () => { notificaciones = []; renderBadge(); renderNotifDropdown(); };
window.marcarSalaLeida = (salaId) => { notificaciones = notificaciones.filter(n => n.salaId !== salaId); renderBadge(); renderNotifDropdown(); };
 
function escucharSalas(currentUser) {
    const salaActual = new URLSearchParams(window.location.search).get("sala");
    SALAS.forEach(sala => {
        const q = query(collection(db, sala.coleccion), orderBy("createdAt", "desc"), limit(10));
        let primera = true;
        onSnapshot(q, (snapshot) => {
            if (primera) { primera = false; return; }
            snapshot.docChanges().forEach(change => {
                if (change.type !== "added") return;
                const data = change.doc.data();
                if (currentUser && data.uid === currentUser.uid) return;
                if (sala.id === salaActual) return;
                const yaExiste = notificaciones.some(n => n.salaId === sala.id && n.texto === data.text && n.usuario === data.displayName);
                if (yaExiste) return;
                notificaciones.unshift({ salaId:sala.id, salaIcono:sala.icono, salaNombre:sala.nombre, usuario:data.displayName||"Usuario", texto:data.text||"" });
                if (notificaciones.length > 20) notificaciones.pop();
                renderBadge();
                renderNotifDropdown();
            });
        });
    });
}
 
function renderContainer(user) {
    const container = document.getElementById('login-container');
    if (!container) return;
 
    // Panel login/usuario — igual que siempre
    if (user) {
        const nombre = user.displayName || user.email.split('@')[0];
        window.currentUserName = nombre;
        const foto = user.photoURL;
        const avatarHTML = foto ? `<img src="${foto}" class="user-avatar-img">` : `<div class="user-avatar">${nombre.charAt(0).toUpperCase()}</div>`;
        container.innerHTML = `
            <div class="user-panel" onclick="this.classList.toggle('open')">
                ${avatarHTML}
                <div class="user-info">
                    <span class="user-label">${t.bunker}</span>
                    <span class="user-name">${nombre}</span>
                </div>
                <i class="fas fa-chevron-down user-chevron"></i>
                <div class="user-dropdown">
                    <a href="perfil.html"><i class="fas fa-user"></i> ${t.perfil}</a>
                    <a href="perfil.html"><i class="fas fa-cog"></i> ${t.config}</a>
                    <div class="dropdown-divider"></div>
                    <a href="#" onclick="event.preventDefault(); cerrarSesion()"><i class="fas fa-sign-out-alt"></i> ${t.salir}</a>
                </div>
            </div>`;
    } else {
        container.innerHTML = `
            <div class="login-panel">
                <input type="email" id="login-email" placeholder="${t.emailPH}">
                <input type="password" id="login-password" placeholder="${t.passPH}">
                <button class="btn-acceder" onclick="iniciarSesion()">${t.acceder}</button>
                <button class="btn-registrarse" onclick="window.location.href='${enlaceRegistro()}'">${t.registrarse}</button>
            </div>
            <button type="button" class="login-olvide notranslate" translate="no" onclick="abrirRecuperarClave()">${textosAcceso().olvide}</button>`;
    }
 
    // Extras — se inyectan directo en el header, separados del login-container
    let extras = document.getElementById("header-extras");
    if (!extras) {
        extras = document.createElement("div");
        extras.id = "header-extras";
        document.querySelector("header").appendChild(extras);
    }
extras.innerHTML = `
    ${user ? `
    <div class="notif-wrap" id="notif-wrap">
        <button class="notif-btn" onclick="toggleNotif(event)">
            <i class="fas fa-bell"></i>
            <span class="notif-badge" id="notif-badge" style="display:none;">0</span>
        </button>
        <div class="notif-dropdown" id="notif-dropdown">
            <div class="notif-header">${t.notifTitulo}</div>
            <div class="notif-empty">${t.sinNotif}</div>
        </div>
    </div>` : ''}
    <div class="lang-wrap" id="lang-wrap">
        <button class="lang-trigger" onclick="toggleLang(event)">
            ${BANDERAS[idiomaActual]} <i class="fas fa-chevron-down lang-chevron"></i>
        </button>
        <div class="lang-dropdown">
            <div class="lang-option ${idiomaActual==='es'?'lang-active':''}" data-lang="es" onclick="cambiarIdioma('es')">${BANDERAS.es} Español</div>
            <div class="lang-option ${idiomaActual==='en'?'lang-active':''}" data-lang="en" onclick="cambiarIdioma('en')">${BANDERAS.en} English</div>
            <div class="lang-option ${idiomaActual==='pt'?'lang-active':''}" data-lang="pt" onclick="cambiarIdioma('pt')">${BANDERAS.pt} Português</div>
        </div>
    </div>`;
}
 

document.addEventListener('click', (e) => {
    const panel = document.querySelector('.user-panel');
    if (panel && !panel.contains(e.target)) panel.classList.remove('open');
    const nw = document.getElementById("notif-wrap");
    if (nw && !nw.contains(e.target)) { notifAbierto = false; nw.classList.remove("notif-open"); }
    const lw = document.getElementById("lang-wrap");
    if (lw && !lw.contains(e.target)) { langAbierto = false; lw.classList.remove("lang-open"); }
});
 
function enlaceRegistro() {
    const pagina = (location.pathname.split("/").pop() || "index.html").replace(/[^a-zA-Z0-9._-]/g, "");
    if (pagina && pagina !== "index.html" && pagina.endsWith(".html")) {
        return `auth.html?next=${encodeURIComponent(pagina)}`;
    }
    return "auth.html";
}

function mensajeErrorAcceso(e, porDefecto) {
    const tx = textosAcceso();
    switch (e && e.code) {
        case "auth/invalid-credential":
        case "auth/invalid-login-credentials":
        case "auth/wrong-password":
        case "auth/user-not-found": return tx.credenciales;
        case "auth/invalid-email":
        case "auth/missing-email": return tx.emailInvalido;
        case "auth/missing-password": return tx.faltan;
        case "auth/too-many-requests": return tx.intentos;
        case "auth/network-request-failed": return tx.red;
        case "auth/user-disabled": return tx.deshabilitada;
        default: return porDefecto;
    }
}

let hostAcceso = null;
let focoPrevio = null;

function cerrarAcceso() {
    if (!hostAcceso) return;
    hostAcceso.remove();
    hostAcceso = null;
    document.removeEventListener("keydown", teclaAcceso, true);
    if (focoPrevio && document.contains(focoPrevio)) focoPrevio.focus();
}

function teclaAcceso(e) {
    if (e.key === "Escape") { e.stopPropagation(); cerrarAcceso(); }
}

function abrirAcceso(contenido) {
    if (!hostAcceso) {
        focoPrevio = document.activeElement;
        hostAcceso = document.createElement("div");
        hostAcceso.id = "ctf-acceso-modal";
        hostAcceso.className = "notranslate";
        hostAcceso.setAttribute("translate", "no");
        hostAcceso.attachShadow({ mode: "open" });
        document.body.appendChild(hostAcceso);
        document.addEventListener("keydown", teclaAcceso, true);
    }
    const raiz = hostAcceso.shadowRoot;
    raiz.innerHTML = `<style>
        * { box-sizing: border-box; }
        .fondo { position: fixed; inset: 0; z-index: 2147483000; display: flex; align-items: center; justify-content: center;
            padding: 16px; background: rgba(0,0,0,.72); backdrop-filter: blur(6px); }
        .caja { width: 100%; max-width: 380px; padding: 24px; background: #0d0d10; color: #ddd;
            border: 1px solid rgba(0,229,255,.4); border-radius: 14px; box-shadow: 0 16px 50px rgba(0,0,0,.9);
            font: 15px/1.45 Arial, sans-serif; text-align: center; }
        h2 { margin: 0 0 10px; color: #00e5ff; font: bold 17px/1.3 'Arial Black', Arial, sans-serif; }
        p { margin: 0 0 16px; }
        input { width: 100%; margin: 0 0 14px; padding: 11px 14px; background: #17171c; color: #fff;
            border: 1px solid #3a3a44; border-radius: 10px; font: 15px Arial, sans-serif; outline: none; }
        input:focus { border-color: #00e5ff; }
        .aviso { margin: 0 0 14px; color: #ff8a8a; font-size: 14px; }
        .aviso:empty { display: none; }
        .botones { display: flex; flex-wrap: wrap; gap: 10px; justify-content: center; }
        button { padding: 10px 18px; border-radius: 20px; border: 1px solid #444; background: transparent; color: #ddd;
            font: bold 13px Arial, sans-serif; cursor: pointer; }
        button.principal { border: 0; background: linear-gradient(135deg, #00e5ff, #ff00ff); color: #000; }
        button:disabled { opacity: .6; cursor: default; }
        button.enlace { margin-top: 14px; padding: 2px; border: 0; color: #9fdfe8; font-weight: normal; text-decoration: underline; }
    </style><div class="fondo"><div class="caja" role="dialog" aria-modal="true" aria-labelledby="titulo">${contenido}</div></div>`;
    raiz.querySelector(".fondo").addEventListener("click", (e) => { if (e.target === e.currentTarget) cerrarAcceso(); });
    raiz.querySelectorAll("[data-cerrar]").forEach(b => b.addEventListener("click", cerrarAcceso));
    return raiz;
}

function mostrarErrorAcceso(mensaje, ofrecerRecuperar) {
    const tx = textosAcceso();
    const raiz = abrirAcceso(`<h2 id="titulo">${tx.tituloError}</h2><p></p>
        <div class="botones"><button type="button" class="principal" data-cerrar>${tx.aceptar}</button></div>
        ${ofrecerRecuperar ? `<button type="button" class="enlace">${tx.olvide}</button>` : ""}`);
    raiz.querySelector("p").textContent = mensaje;
    raiz.querySelector(".enlace")?.addEventListener("click", () => window.abrirRecuperarClave());
    raiz.querySelector(".principal").focus();
}

window.abrirRecuperarClave = () => {
    const tx = textosAcceso();
    const raiz = abrirAcceso(`<h2 id="titulo">${tx.tituloRecuperar}</h2><p>${tx.ayuda}</p>
        <form novalidate>
            <input type="email" autocomplete="email" placeholder="Email" aria-label="Email">
            <div class="aviso" role="alert"></div>
            <div class="botones">
                <button type="submit" class="principal">${tx.enviar}</button>
                <button type="button" data-cerrar>${tx.cancelar}</button>
            </div>
        </form>`);
    const form = raiz.querySelector("form");
    const input = raiz.querySelector("input");
    const aviso = raiz.querySelector(".aviso");
    const boton = raiz.querySelector(".principal");
    input.value = (document.getElementById('login-email')?.value || "").trim();
    input.focus();
    form.addEventListener("submit", async (e) => {
        e.preventDefault();
        if (boton.disabled) return;
        const email = input.value.trim();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { aviso.textContent = tx.emailInvalido; input.focus(); return; }
        aviso.textContent = "";
        boton.disabled = true;
        boton.textContent = tx.enviando;
        try {
            auth.languageCode = TEXTOS_ACCESO[idiomaActual] ? idiomaActual : "es";
            await sendPasswordResetEmail(auth, email);
        } catch (err) {
            // Misma respuesta exista o no la cuenta, para no revelar qué emails están registrados.
            if (err.code !== "auth/user-not-found") {
                aviso.textContent = mensajeErrorAcceso(err, tx.errorEnvio);
                boton.disabled = false;
                boton.textContent = tx.enviar;
                return;
            }
        }
        if (!form.isConnected) return;
        const listo = abrirAcceso(`<h2 id="titulo">${tx.tituloRecuperar}</h2><p>${tx.enviado}</p>
            <div class="botones"><button type="button" class="principal" data-cerrar>${tx.cerrar}</button></div>`);
        listo.querySelector(".principal").focus();
    });
};

window.iniciarSesion = async () => {
    const email = document.getElementById('login-email').value.trim();
    const password = document.getElementById('login-password').value;
    if (!email || !password) { mostrarErrorAcceso(textosAcceso().faltan, false); return; }
    try {
        await signInWithEmailAndPassword(auth, email, password);
        location.reload();
    } catch (e) {
        const tx = textosAcceso();
        const mensaje = mensajeErrorAcceso(e, tx.generico);
        mostrarErrorAcceso(mensaje, mensaje === tx.credenciales || mensaje === tx.intentos);
    }
};
 
window.cerrarSesion = () => { signOut(auth).then(() => location.reload()); };
 
onAuthStateChanged(auth, (user) => {
    window.currentUser = user || null;
    renderContainer(user);
    if (user) escucharSalas(user);
});
 
