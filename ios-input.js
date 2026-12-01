/* V2.3.2: keep login focus within a real gesture in iOS Home Screen mode. */
(() => {
    'use strict';
    const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) ||
        (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const standalone = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
    const login = document.getElementById('desktop-login');
    if (!login) return;

    // These attributes also support normal browser and password-manager input.
    const username = document.getElementById('desktop-username');
    const password = document.getElementById('desktop-password');
    username.setAttribute('autocapitalize', 'none');
    username.setAttribute('autocorrect', 'off');
    username.setAttribute('spellcheck', 'false');
    username.setAttribute('inputmode', 'text');
    username.setAttribute('enterkeyhint', 'next');
    password.setAttribute('enterkeyhint', 'go');
    if (!ios || !standalone) return;

    let lastInput = username;
    let touch = null;
    const editable = element => element instanceof HTMLInputElement &&
        login.contains(element) && !element.disabled && !element.readOnly &&
        !['checkbox', 'radio', 'button', 'submit', 'hidden'].includes(element.type) &&
        element.getClientRects().length > 0;
    const focusNow = (input, reset = false) => {
        if (!editable(input)) return;
        const start = input.selectionStart, end = input.selectionEnd;
        if (reset) input.blur();
        // Do not defer this to a timer or promise: iOS requires the tap gesture.
        input.focus();
        if (start !== null && end !== null) {
            try { input.setSelectionRange(start, end); } catch {}
        }
    };

    login.addEventListener('focusin', event => {
        if (editable(event.target)) lastInput = event.target;
    });
    login.addEventListener('touchstart', event => {
        const point = event.touches[0];
        touch = event.touches.length === 1 && editable(event.target)
            ? { input: event.target, x: point.clientX, y: point.clientY } : null;
    }, { passive: true });
    login.addEventListener('touchend', event => {
        const pending = touch;
        touch = null;
        const point = event.changedTouches[0];
        if (!pending || !point || event.touches.length || event.target !== pending.input ||
            Math.hypot(point.clientX - pending.x, point.clientY - pending.y) > 12) return;
        if (document.activeElement !== pending.input) focusNow(pending.input);
    }, { passive: true });
    login.addEventListener('touchcancel', () => { touch = null; }, { passive: true });
    login.addEventListener('click', event => {
        const button = event.target.closest('button');
        if (button?.getAttribute('onclick')?.startsWith('togglePasswordVisibility(')) {
            focusNow(button.parentElement.querySelector('input'));
        }
    });

    // Discard stale native focus after suspension without clearing any values.
    const releaseFocus = () => {
        touch = null;
        if (login.contains(document.activeElement)) document.activeElement.blur();
    };
    document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'hidden') releaseFocus();
    });
    window.addEventListener('pagehide', releaseFocus);
    window.addEventListener('pageshow', event => { if (event.persisted) releaseFocus(); });

    const help = document.getElementById('ios-login-help');
    help.hidden = false;
    document.getElementById('ios-retry-keyboard').addEventListener('click', () => {
        const input = editable(lastInput) ? lastInput : username;
        focusNow(input, true);
    });
    const browserUrl = new URL('./index.html', location.href);
    browserUrl.searchParams.set('cpr-mode', 'desktop');
    document.getElementById('ios-browser-login').href = browserUrl.href;
})();
