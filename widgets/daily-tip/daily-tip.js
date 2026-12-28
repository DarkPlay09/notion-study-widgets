
const storageKey = 'dark-academia-custom-tips';

const defaultTips = [
    {
        text: 'La régularité vaut mieux que la perfection.',
        category: 'Discipline'
    },
    {
        text: 'Un petit progrès chaque jour finit par produire de grands résultats.',
        category: 'Motivation'
    },
    {
        text: 'Commence par la tâche que tu repousses depuis le plus longtemps.',
        category: 'Productivité'
    },
    {
        text: 'Apprends pour comprendre, pas seulement pour retenir.',
        category: 'Apprentissage'
    },
    {
        text: 'Préparer sa journée la veille, c’est offrir du temps à son futur soi.',
        category: 'Organisation'
    },
    {
        text: 'Le repos fait partie du travail, il ne s’y oppose pas.',
        category: 'Bien-être'
    },
    {
        text: 'La discipline prend le relais lorsque la motivation disparaît.',
        category: 'Discipline'
    },
    {
        text: 'Tu n’as pas besoin de tout réussir aujourd’hui. Tu dois simplement avancer.',
        category: 'Motivation'
    },
    {
        text: 'Une heure de concentration vaut mieux que trois heures de distraction.',
        category: 'Productivité'
    },
    {
        text: 'Explique ce que tu apprends avec tes propres mots.',
        category: 'Apprentissage'
    },
    {
        text: 'Divise les grandes tâches en petites étapes réalisables.',
        category: 'Organisation'
    },
    {
        text: 'Accorde-toi des pauses avant que ton esprit ne les réclame.',
        category: 'Bien-être'
    },
    {
        text: 'Construis des habitudes que tu peux maintenir, même les jours difficiles.',
        category: 'Discipline'
    },
    {
        text: 'Compare-toi à la personne que tu étais hier, pas aux autres.',
        category: 'Motivation'
    },
    {
        text: 'Fais une chose à la fois, mais fais-la pleinement.',
        category: 'Productivité'
    },
    {
        text: 'Les erreurs sont des informations, pas des verdicts.',
        category: 'Apprentissage'
    },
    {
        text: 'Choisis trois priorités pour ta journée et commence par la plus importante.',
        category: 'Organisation'
    },
    {
        text: 'Une bonne nuit de sommeil prépare une meilleure journée d’apprentissage.',
        category: 'Bien-être'
    },
    {
        text: 'Les habitudes silencieuses construisent les réussites visibles.',
        category: 'Discipline'
    },
    {
        text: 'Ne laisse pas une mauvaise journée définir toute ta semaine.',
        category: 'Motivation'
    },
    {
        text: 'Éloigne les distractions avant de commencer à travailler.',
        category: 'Productivité'
    },
    {
        text: 'Pose des questions, même lorsque les réponses semblent évidentes.',
        category: 'Apprentissage'
    },
    {
        text: 'Un espace de travail organisé laisse davantage de place à la réflexion.',
        category: 'Organisation'
    },
    {
        text: 'Prends le temps de respirer, de marcher et de quitter ton écran.',
        category: 'Bien-être'
    },
    {
        text: 'La constance transforme les efforts ordinaires en compétences durables.',
        category: 'Discipline'
    },
    {
        text: 'Chaque difficulté surmontée élargit ce dont tu es capable.',
        category: 'Motivation'
    },
    {
        text: 'Terminer une tâche imparfaite vaut mieux que poursuivre une perfection inaccessible.',
        category: 'Productivité'
    },
    {
        text: 'Révise régulièrement plutôt que de tout apprendre au dernier moment.',
        category: 'Apprentissage'
    },
    {
        text: 'Planifie ton temps, mais laisse une place aux imprévus.',
        category: 'Organisation'
    },
    {
        text: 'Ta valeur ne se mesure pas uniquement à tes résultats.',
        category: 'Bien-être'
    }
];

const tipText = document.getElementById('tip-text');
const tipCategory = document.getElementById('tip-category');
const currentDate = document.getElementById('current-date');

const refreshButton = document.getElementById('refresh-tip');
const settingsButton = document.getElementById('settings-button');
const settingsPanel = document.getElementById('settings-panel');
const resetButton = document.getElementById('reset-tip');

const form = document.getElementById('tip-form');
const newTipInput = document.getElementById('new-tip');
const newCategoryInput = document.getElementById('new-category');
const customTipsContainer = document.getElementById('custom-tips');
const storageMessage = document.getElementById('storage-message');

let currentTip = null;
let lastDay = null;

function loadCustomTips() {
    try {
        const saved = JSON.parse(
            localStorage.getItem(storageKey)
        );

        return Array.isArray(saved)
            ? saved.filter(tip =>
                tip &&
                typeof tip.id === 'string' &&
                typeof tip.text === 'string' &&
                typeof tip.category === 'string'
            )
            : [];
    } catch {
        return [];
    }
}

let customTips = loadCustomTips();

function saveCustomTips() {
    try {
        localStorage.setItem(
            storageKey,
            JSON.stringify(customTips)
        );
        window.dispatchEvent(new Event('study-save'));

        storageMessage.textContent = '';
    } catch {
        storageMessage.textContent =
            'Le stockage local est indisponible.';
    }
}

function refreshIcons() {
    window.lucide?.createIcons();
}

function getAllTips() {
    return [...defaultTips, ...customTips];
}

function getDayNumber() {
    const now = new Date();

    return Math.floor(
        Date.UTC(
            now.getFullYear(),
            now.getMonth(),
            now.getDate()
        ) / 86400000
    );
}

function getDailyTip() {
    const tips = getAllTips();
    const day = getDayNumber();

    return tips[day % tips.length];
}

function updateDate() {
    const formatted = new Intl.DateTimeFormat(
        'fr-BE',
        {
            weekday: 'long',
            day: 'numeric',
            month: 'long'
        }
    ).format(new Date());

    currentDate.textContent =
        formatted.charAt(0).toUpperCase() +
        formatted.slice(1);
}

function displayTip(tip) {
    currentTip = tip;

    tipText.textContent = tip.text;
    tipCategory.textContent = tip.category;

    tipText.classList.remove('tip-animation');

    void tipText.offsetWidth;

    tipText.classList.add('tip-animation');

    updateDate();
}

function showDailyTip() {
    lastDay = getDayNumber();

    displayTip(getDailyTip());
}

function showRandomTip() {
    const tips = getAllTips();

    const availableTips = tips.filter(
        tip => tip.text !== currentTip?.text
    );

    if (!availableTips.length) return;

    const index = Math.floor(
        Math.random() * availableTips.length
    );

    displayTip(availableTips[index]);
}

function renderCustomTips() {
    customTipsContainer.replaceChildren();

    if (customTips.length === 0) {
        const message = document.createElement('p');

        message.className = 'empty-state';
        message.textContent =
            'Aucun conseil personnalisé pour le moment.';

        customTipsContainer.appendChild(message);

        return;
    }

    customTips.forEach(tip => {
        const item = document.createElement('div');
        item.className = 'custom-tip';

        const text = document.createElement('span');

        text.className = 'custom-tip-text';
        text.textContent = tip.text;

        const deleteButton = document.createElement('button');

        deleteButton.type = 'button';
        deleteButton.className = 'icon-button delete-tip';
        deleteButton.innerHTML = '<i data-lucide="trash-2"></i>';

        deleteButton.setAttribute(
            'aria-label',
            'Supprimer ce conseil'
        );

        deleteButton.addEventListener('click', () => {
            if (!confirm('Supprimer ce conseil ?')) return;

            customTips = customTips.filter(
                item => item.id !== tip.id
            );

            saveCustomTips();
            renderCustomTips();

            if (currentTip?.id === tip.id) {
                showDailyTip();
            }
        });

        item.append(text, deleteButton);
        customTipsContainer.appendChild(item);
    });

    refreshIcons();
}

function checkDayChange() {
    if (getDayNumber() !== lastDay) {
        showDailyTip();
    }
}

form.addEventListener('submit', event => {
    event.preventDefault();

    const text = newTipInput.value.trim();

    if (!text || text.length > 300) return;

    const tip = {
        id: crypto.randomUUID(),
        text,
        category: newCategoryInput.value
    };

    customTips.push(tip);

    saveCustomTips();
    renderCustomTips();
    displayTip(tip);

    form.reset();
});

settingsButton.addEventListener('click', () => {
    settingsPanel.hidden = !settingsPanel.hidden;

    settingsButton.setAttribute(
        'aria-expanded',
        String(!settingsPanel.hidden)
    );
});

refreshButton.addEventListener('click', showRandomTip);

resetButton.addEventListener('click', showDailyTip);

window.addEventListener('storage', event => {
    if (event.key === storageKey) {
        customTips = loadCustomTips();
        renderCustomTips();
        showDailyTip();
    }
});

window.addEventListener('focus', checkDayChange);

document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
        checkDayChange();
    }
});

setInterval(checkDayChange, 60000);

showDailyTip();
renderCustomTips();
refreshIcons();
