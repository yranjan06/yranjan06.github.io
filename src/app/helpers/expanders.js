// Tap-to-expand on phones: card "details" buttons, "show all" under long lists,
// and skill group headers. One delegated listener, so it survives SPA
// re-renders. The buttons are hidden on desktop, where everything is open.
let bound = false;

function toggle(target, button, labels) {
    const open = target.classList.toggle("is-open");
    button.setAttribute("aria-expanded", String(open));
    if (labels) button.textContent = open ? labels[1] : labels[0];
}

export default function initExpanders() {
    if (bound) return;
    bound = true;

    document.addEventListener("click", (e) => {
        const skill = e.target.closest(".bp-skills__name");
        if (skill) {
            toggle(skill.closest(".bp-skills__row"), skill);
            return;
        }

        const btn = e.target.closest(".bp-more");
        if (!btn) return;

        if (btn.classList.contains("bp-more--list")) {
            toggle(btn.previousElementSibling, btn, [btn.dataset.more, btn.dataset.less]);
            return;
        }

        const card = btn.closest(".bp-cell, .bp-job");
        if (card) toggle(card, btn, ["details", "less"]);
    });
}
