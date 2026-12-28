
const storageKey = 'dark-academia-resources';

const icons = [
    'graduation-cap',
    'book-open',
    'library-big',
    'mail',
    'calendar-days',
    'folder',
    'file-text',
    'github',
    'gitlab',
    'code',
    'terminal',
    'database',
    'monitor',
    'figma',
    'palette',
    'brain',
    'globe',
    'languages',
    'calculator',
    'video',
    'cloud',
    'link',
    'bookmark',
    'notebook-pen'
];

const defaultCategories = [
    'Études',
    'Développement',
    'Design',
    'Productivité',
    'Documentation',
    'Personnel'
];

const defaultResources = [
    {
        id: 'helmo',
        name: 'HELMo',
        url: 'https://www.helmo.be/',
        category: 'Études',
        icon: 'graduation-cap',
        favorite: true
    },
    {
        id: 'outlook',
        name: 'Outlook',
        url: 'https://outlook.office.com/',
        category: 'Études',
        icon: 'mail',
        favorite: false
    },
    {
        id: 'github',
        name: 'GitHub',
        url: 'https://github.com/',
        category: 'Développement',
        icon: 'github',
        favorite: true
    },
    {
        id: 'gitlab',
        name: 'GitLab',
        url: 'https://gitlab.com/',
        category: 'Développement',
        icon: 'gitlab',
        favorite: false
    },
    {
        id: 'stackoverflow',
        name: 'Stack Overflow',
        url: 'https://stackoverflow.com/',
        category: 'Développement',
        icon: 'code',
        favorite: false
    },
    {
        id: 'mdn',
        name: 'MDN Web Docs',
        url: 'https://developer.mozilla.org/fr/',
        category: 'Documentation',
        icon: 'book-open',
        favorite: false
    },
    {
        id: 'microsoft-learn',
        name: 'Microsoft Learn',
        url: 'https://learn.microsoft.com/fr-fr/',
        category: 'Documentation',
        icon: 'monitor',
        favorite: false
    },
    {
        id: 'figma',
        name: 'Figma',
        url: 'https://www.figma.com/',
        category: 'Design',
        icon: 'figma',
        favorite: false
    },
    {
        id: 'notion',
        name: 'Notion',
        url: 'https://www.notion.so/',
        category: 'Productivité',
        icon: 'notebook-pen',
        favorite: false
    },
    {
        id: 'chatgpt',
        name: 'ChatGPT',
        url: 'https://chatgpt.com/',
        category: 'Productivité',
        icon: 'brain',
        favorite: false
    }
];

const widget = document.querySelector('.resources-widget');

const list = document.getElementById('resources-list');
const searchInput = document.getElementById('search-resources');
const manageButton = document.getElementById('manage-resources');
const addButton = document.getElementById('add-resource');

const form = document.getElementById('resource-form');
const formTitle = document.getElementById('form-title');

const nameInput = document.getElementById('resource-name');
const urlInput = document.getElementById('resource-url');
const categoryInput = document.getElementById('resource-category');
const favoriteInput = document.getElementById('resource-favorite');

const categoryOptions = document.getElementById('category-options');
const iconPicker = document.getElementById('icon-picker');

const deleteButton = document.getElementById('delete-resource');
const cancelButton = document.getElementById('cancel-form');

const resourceCount = document.getElementById('resource-count');
const storageMessage = document.getElementById('storage-message');

let editingId = null;
let selectedIcon = 'link';
let editMode = false;

function isValidUrl(value) {
    try {
        const url = new URL(value);

        return ['http:', 'https:'].includes(url.protocol);
    } catch {
        return false;
    }
}

function loadResources() {
    try {
        const saved = JSON.parse(
            localStorage.getItem(storageKey)
        );

        if (!Array.isArray(saved)) {
            return structuredClone(defaultResources);
        }

        return saved.filter(resource =>
            resource &&
            typeof resource.id === 'string' &&
            typeof resource.name === 'string' &&
            typeof resource.category === 'string' &&
            isValidUrl(resource.url)
        );
    } catch {
        return structuredClone(defaultResources);
    }
}

let resources = loadResources();

function saveResources() {
    try {
        localStorage.setItem(
            storageKey,
            JSON.stringify(resources)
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

function createIcon(name) {
    const icon = document.createElement('i');

    icon.setAttribute('data-lucide', name);

    return icon;
}

function getDomain(url) {
    try {
        return new URL(url).hostname.replace(/^www\./, '');
    } catch {
        return '';
    }
}

function normalizeText(value) {
    return value
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase();
}

function getFilteredResources() {
    const query = normalizeText(searchInput.value.trim());

    if (!query) return resources;

    return resources.filter(resource => {
        const searchableText = normalizeText([
            resource.name,
            resource.category,
            resource.url
        ].join(' '));

        return searchableText.includes(query);
    });
}

function createResourceItem(resource) {
    const item = document.createElement('div');

    item.className = 'resource-item';

    const link = document.createElement('a');

    link.className = 'resource-link';
    link.href = resource.url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.title = resource.name;

    const iconContainer = document.createElement('span');

    iconContainer.className = 'resource-icon';

    iconContainer.appendChild(
        createIcon(
            icons.includes(resource.icon)
                ? resource.icon
                : 'link'
        )
    );

    const info = document.createElement('span');
    info.className = 'resource-info';

    const name = document.createElement('span');
    name.className = 'resource-name';
    name.textContent = resource.name;

    const domain = document.createElement('span');
    domain.className = 'resource-domain';
    domain.textContent = getDomain(resource.url);

    info.append(name, domain);

    const externalIcon = createIcon('external-link');
    externalIcon.className = 'external-icon';

    link.append(iconContainer, info, externalIcon);

    const favoriteButton = document.createElement('button');

    favoriteButton.type = 'button';
    favoriteButton.className = 'icon-button favorite-button';

    favoriteButton.classList.toggle(
        'is-favorite',
        resource.favorite === true
    );

    favoriteButton.setAttribute(
        'aria-label',
        resource.favorite
            ? 'Retirer des favoris'
            : 'Ajouter aux favoris'
    );

    favoriteButton.setAttribute(
        'aria-pressed',
        String(resource.favorite === true)
    );

    favoriteButton.appendChild(createIcon('star'));

    favoriteButton.addEventListener('click', () => {
        resource.favorite = !resource.favorite;

        saveResources();
        renderResources();
    });

    const editButton = document.createElement('button');

    editButton.type = 'button';
    editButton.className = 'icon-button edit-resource';

    editButton.setAttribute(
        'aria-label',
        'Modifier ' + resource.name
    );

    editButton.appendChild(createIcon('pencil'));

    editButton.addEventListener('click', () => {
        openForm(resource.id);
    });

    item.append(link, favoriteButton, editButton);

    return item;
}

function createCategory(name, items) {
    const section = document.createElement('section');

    section.className = 'resource-category';

    const title = document.createElement('h3');

    title.className = 'category-title';
    title.textContent = name;

    section.appendChild(title);

    items
        .slice()
        .sort((a, b) => a.name.localeCompare(b.name, 'fr'))
        .forEach(resource => {
            section.appendChild(
                createResourceItem(resource)
            );
        });

    return section;
}

function renderResources() {
    list.replaceChildren();

    const filtered = getFilteredResources();

    if (filtered.length === 0) {
        const message = document.createElement('p');

        message.className = 'empty-state';

        message.textContent = searchInput.value.trim()
            ? 'Aucune ressource trouvée.'
            : 'Ajoute ta première ressource.';

        list.appendChild(message);
    }

    const favorites = filtered.filter(
        resource => resource.favorite
    );

    if (favorites.length > 0) {
        list.appendChild(
            createCategory('Favoris', favorites)
        );
    }

    const categories = new Map();

    filtered
        .filter(resource => !resource.favorite)
        .forEach(resource => {
            if (!categories.has(resource.category)) {
                categories.set(resource.category, []);
            }

            categories.get(resource.category).push(resource);
        });

    [...categories.keys()]
        .sort((a, b) => a.localeCompare(b, 'fr'))
        .forEach(category => {
            list.appendChild(
                createCategory(
                    category,
                    categories.get(category)
                )
            );
        });

    const count = resources.length;

    resourceCount.textContent = searchInput.value.trim()
        ? `${filtered.length} / ${count} ressources`
        : `${count} ressource${count !== 1 ? 's' : ''}`;

    refreshIcons();
}

function renderCategoryOptions() {
    categoryOptions.replaceChildren();

    const categories = [...new Set([
        ...defaultCategories,
        ...resources.map(resource => resource.category)
    ])].sort((a, b) => a.localeCompare(b, 'fr'));

    categories.forEach(category => {
        const option = document.createElement('option');

        option.value = category;

        categoryOptions.appendChild(option);
    });
}

function renderIconPicker() {
    iconPicker.replaceChildren();

    icons.forEach(icon => {
        const button = document.createElement('button');

        button.type = 'button';
        button.className = 'icon-option';
        button.title = icon;

        button.setAttribute('aria-label', icon);

        button.setAttribute(
            'aria-pressed',
            String(icon === selectedIcon)
        );

        button.classList.toggle(
            'selected',
            icon === selectedIcon
        );

        button.appendChild(createIcon(icon));

        button.addEventListener('click', () => {
            selectedIcon = icon;

            renderIconPicker();
        });

        iconPicker.appendChild(button);
    });

    refreshIcons();
}

function openForm(id = null) {
    editingId = id;

    const resource = resources.find(
        item => item.id === id
    );

    formTitle.textContent = resource
        ? 'Modifier la ressource'
        : 'Nouvelle ressource';

    nameInput.value = resource?.name || '';
    urlInput.value = resource?.url || '';
    categoryInput.value = resource?.category || 'Études';
    favoriteInput.checked = resource?.favorite === true;

    selectedIcon = resource?.icon || 'link';

    urlInput.setCustomValidity('');

    deleteButton.hidden = !resource;

    renderCategoryOptions();
    renderIconPicker();

    form.hidden = false;
    nameInput.focus();
}

function closeForm() {
    editingId = null;
    form.hidden = true;

    form.reset();
    urlInput.setCustomValidity('');
}

function toggleEditMode() {
    editMode = !editMode;

    widget.classList.toggle('edit-mode', editMode);
    manageButton.classList.toggle('active', editMode);

    manageButton.setAttribute(
        'aria-pressed',
        String(editMode)
    );

    if (!editMode) {
        closeForm();
    }
}

form.addEventListener('submit', event => {
    event.preventDefault();

    const name = nameInput.value.trim();
    const url = urlInput.value.trim();
    const category = categoryInput.value.trim();

    if (!name || !category) return;

    if (!isValidUrl(url)) {
        urlInput.setCustomValidity(
            'Veuillez saisir une adresse HTTP ou HTTPS.'
        );

        urlInput.reportValidity();
        return;
    }

    const existingCategory = resources.find(resource =>
        normalizeText(resource.category) ===
        normalizeText(category)
    )?.category;

    const resource = {
        id: editingId || crypto.randomUUID(),
        name,
        url,
        category: existingCategory || category,
        icon: selectedIcon,
        favorite: favoriteInput.checked
    };

    const index = resources.findIndex(
        item => item.id === editingId
    );

    if (index === -1) {
        resources.push(resource);
    } else {
        resources[index] = resource;
    }

    saveResources();
    renderResources();
    closeForm();
});

urlInput.addEventListener('input', () => {
    urlInput.setCustomValidity('');
});

deleteButton.addEventListener('click', () => {
    if (!editingId) return;

    if (!confirm('Supprimer définitivement cette ressource ?')) {
        return;
    }

    resources = resources.filter(
        resource => resource.id !== editingId
    );

    saveResources();
    renderResources();
    closeForm();
});

searchInput.addEventListener('input', renderResources);
manageButton.addEventListener('click', toggleEditMode);
addButton.addEventListener('click', () => openForm());
cancelButton.addEventListener('click', closeForm);

window.addEventListener('storage', event => {
    if (event.key === storageKey) {
        resources = loadResources();

        renderResources();
        renderCategoryOptions();
    }
});

renderResources();
renderCategoryOptions();
refreshIcons();
