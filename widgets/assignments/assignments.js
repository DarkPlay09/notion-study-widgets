
const storageKey = 'dark-academia-assignments';
const coursesKey = 'dark-academia-courses';

const priorities = {
    'Haute': {
        className: 'priority-high',
        order: 0
    },
    'Moyenne': {
        className: 'priority-medium',
        order: 1
    },
    'Basse': {
        className: 'priority-low',
        order: 2
    }
};

const statuses = {
    'À faire': 'status-todo',
    'En cours': 'status-progress',
    'Terminé': 'status-done'
};

const statusOrder = [
    'À faire',
    'En cours',
    'Terminé'
];

const defaultAssignments = [
    {
        id: 'demo-1',
        name: 'Lire : L’héritage culturel',
        priority: 'Haute',
        course: 'Histoire des civilisations',
        date: '2027-05-12',
        status: 'À faire'
    },
    {
        id: 'demo-2',
        name: 'Exposé oral',
        priority: 'Moyenne',
        course: 'Anthropologie culturelle',
        date: '2027-05-15',
        status: 'En cours'
    },
    {
        id: 'demo-3',
        name: 'Devoir n°1',
        priority: 'Haute',
        course: 'Japonais 1',
        date: '2027-05-18',
        status: 'À faire'
    },
    {
        id: 'demo-4',
        name: 'Présentation PowerPoint',
        priority: 'Moyenne',
        course: 'Méthodologie universitaire',
        date: '2027-05-20',
        status: 'À faire'
    },
    {
        id: 'demo-5',
        name: 'Analyse de texte',
        priority: 'Basse',
        course: 'Coréen élémentaire 1',
        date: '2027-05-22',
        status: 'À faire'
    }
];

const list = document.getElementById('assignments-list');
const form = document.getElementById('assignment-form');
const formTitle = document.getElementById('form-title');

const nameInput = document.getElementById('assignment-name');
const courseInput = document.getElementById('assignment-course');
const priorityInput = document.getElementById('assignment-priority');
const dateInput = document.getElementById('assignment-date');
const statusInput = document.getElementById('assignment-status');

const coursesOptions = document.getElementById('courses-options');
const statusFilter = document.getElementById('status-filter');
const sortFilter = document.getElementById('sort-filter');

const addButton = document.getElementById('add-assignment');
const deleteButton = document.getElementById('delete-assignment');
const cancelButton = document.getElementById('cancel-form');

const taskCount = document.getElementById('task-count');
const progressBar = document.getElementById('progress-bar');
const progressValue = document.getElementById('progress-value');
const storageMessage = document.getElementById('storage-message');

let editingId = null;

function loadAssignments() {
    try {
        const saved = JSON.parse(
            localStorage.getItem(storageKey)
        );

        return Array.isArray(saved)
            ? saved
            : structuredClone(defaultAssignments);
    } catch {
        return structuredClone(defaultAssignments);
    }
}

let assignments = loadAssignments();

function saveAssignments() {
    try {
        localStorage.setItem(
            storageKey,
            JSON.stringify(assignments)
        );
        window.dispatchEvent(new Event('study-save'));

        storageMessage.textContent = '';
    } catch {
        storageMessage.textContent =
            'Le stockage local est indisponible.';
    }
}

function loadCourses() {
    try {
        const saved = JSON.parse(
            localStorage.getItem(coursesKey)
        );

        if (Array.isArray(saved)) {
            return saved
                .map(course => course.name)
                .filter(name => typeof name === 'string');
        }
    } catch {
        return [];
    }

    return [...new Set(
        defaultAssignments.map(task => task.course)
    )];
}

function refreshCourses() {
    coursesOptions.replaceChildren();

    loadCourses().forEach(course => {
        const option = document.createElement('option');
        option.value = course;
        coursesOptions.appendChild(option);
    });
}

function refreshIcons() {
    window.lucide?.createIcons();
}

function getToday() {
    const now = new Date();

    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
}

function formatDate(value) {
    if (!value) return '—';

    const date = new Date(value + 'T12:00:00');

    if (Number.isNaN(date.getTime())) {
        return '—';
    }

    const options = {
        day: 'numeric',
        month: 'short'
    };

    if (date.getFullYear() !== new Date().getFullYear()) {
        options.year = 'numeric';
    }

    return new Intl.DateTimeFormat(
        'fr-BE',
        options
    ).format(date);
}

function createCell(content, className = '') {
    const cell = document.createElement('td');

    if (className) {
        cell.className = className;
    }

    if (content instanceof Node) {
        cell.appendChild(content);
    } else {
        cell.textContent = content;
    }

    return cell;
}

function createPriorityBadge(priority) {
    const badge = document.createElement('span');

    badge.className = 'priority-badge ' +
        (priorities[priority]?.className || 'priority-medium');

    badge.textContent = priority;

    return badge;
}

function createStatusBadge(assignment) {
    const button = document.createElement('button');

    button.type = 'button';

    button.className = 'status-badge ' +
        (statuses[assignment.status] || 'status-todo');

    button.textContent = assignment.status;

    button.title = 'Cliquer pour changer le statut';

    button.addEventListener('click', () => {
        const index = statusOrder.indexOf(assignment.status);

        assignment.status =
            statusOrder[(index + 1) % statusOrder.length];

        saveAssignments();
        renderAssignments();
    });

    return button;
}

function createAssignmentRow(assignment) {
    const row = document.createElement('tr');

    row.classList.toggle(
        'completed',
        assignment.status === 'Terminé'
    );

    const nameButton = document.createElement('button');

    nameButton.type = 'button';
    nameButton.className = 'task-name';
    nameButton.textContent = assignment.name;

    nameButton.addEventListener('click', () => {
        openForm(assignment.id);
    });

    const dateCell = createCell(
        formatDate(assignment.date),
        'task-date'
    );

    if (assignment.date && assignment.status !== 'Terminé') {
        const today = getToday();

        if (assignment.date < today) {
            dateCell.classList.add('overdue');
            dateCell.title = 'Échéance dépassée';
        } else if (assignment.date === today) {
            dateCell.classList.add('today');
            dateCell.title = 'À rendre aujourd’hui';
        }
    }

    const editButton = document.createElement('button');

    editButton.type = 'button';
    editButton.className = 'edit-button';
    editButton.title = 'Modifier le devoir';

    editButton.setAttribute(
        'aria-label',
        'Modifier ' + assignment.name
    );

    editButton.innerHTML = '<i data-lucide="ellipsis"></i>';

    editButton.addEventListener('click', () => {
        openForm(assignment.id);
    });

    row.append(
        createCell(nameButton),
        createCell(createPriorityBadge(assignment.priority)),
        createCell(assignment.course || '—', 'task-course'),
        dateCell,
        createCell(createStatusBadge(assignment)),
        createCell(editButton)
    );

    return row;
}

function getFilteredAssignments() {
    const filter = statusFilter.value;
    const sort = sortFilter.value;

    const result = assignments.filter(assignment => {
        return filter === 'all' ||
            assignment.status === filter;
    });

    return result.sort((a, b) => {
        if (sort === 'priority') {
            return (priorities[a.priority]?.order ?? 1) -
                (priorities[b.priority]?.order ?? 1);
        }

        if (sort === 'name') {
            return a.name.localeCompare(b.name, 'fr');
        }

        return (a.date || '9999-12-31')
            .localeCompare(b.date || '9999-12-31');
    });
}

function updateProgress() {
    const total = assignments.length;

    const completed = assignments.filter(
        assignment => assignment.status === 'Terminé'
    ).length;

    const remaining = total - completed;

    const percentage = total
        ? Math.round(completed / total * 100)
        : 0;

    taskCount.textContent = remaining +
        (remaining === 1 ? ' tâche restante' : ' tâches restantes');

    progressValue.textContent = `${percentage} %`;
    progressBar.style.width = `${percentage}%`;

    progressBar.parentElement.setAttribute(
        'aria-valuenow',
        percentage
    );
}

function renderAssignments() {
    list.replaceChildren();

    const filtered = getFilteredAssignments();

    if (filtered.length === 0) {
        const row = document.createElement('tr');

        const cell = createCell(
            'Aucun devoir à afficher.',
            'empty-state'
        );

        cell.colSpan = 6;

        row.appendChild(cell);
        list.appendChild(row);
    } else {
        filtered.forEach(assignment => {
            list.appendChild(
                createAssignmentRow(assignment)
            );
        });
    }

    updateProgress();
    refreshIcons();
}

function openForm(id = null) {
    editingId = id;

    const assignment = assignments.find(
        item => item.id === id
    );

    formTitle.textContent = assignment
        ? 'Modifier le devoir'
        : 'Ajouter un devoir';

    nameInput.value = assignment?.name || '';
    courseInput.value = assignment?.course || '';
    priorityInput.value = assignment?.priority || 'Moyenne';
    dateInput.value = assignment?.date || '';
    statusInput.value = assignment?.status || 'À faire';

    deleteButton.hidden = !assignment;

    refreshCourses();

    form.hidden = false;
    nameInput.focus();
}

function closeForm() {
    editingId = null;
    form.hidden = true;
    form.reset();
}

form.addEventListener('submit', event => {
    event.preventDefault();

    const name = nameInput.value.trim();

    if (!name) return;

    const assignment = {
        id: editingId || crypto.randomUUID(),
        name,
        course: courseInput.value.trim(),
        priority: priorityInput.value,
        date: dateInput.value,
        status: statusInput.value
    };

    const index = assignments.findIndex(
        item => item.id === editingId
    );

    if (index === -1) {
        assignments.push(assignment);
    } else {
        assignments[index] = assignment;
    }

    saveAssignments();
    renderAssignments();
    closeForm();
});

deleteButton.addEventListener('click', () => {
    if (!editingId) return;

    if (!confirm('Supprimer définitivement ce devoir ?')) {
        return;
    }

    assignments = assignments.filter(
        item => item.id !== editingId
    );

    saveAssignments();
    renderAssignments();
    closeForm();
});

addButton.addEventListener('click', () => {
    openForm();
});

cancelButton.addEventListener('click', closeForm);

statusFilter.addEventListener('change', renderAssignments);
sortFilter.addEventListener('change', renderAssignments);

window.addEventListener('storage', event => {
    if (event.key === coursesKey) {
        refreshCourses();
    }

    if (event.key === storageKey) {
        assignments = loadAssignments();
        renderAssignments();
    }
});

window.addEventListener('focus', refreshCourses);

refreshCourses();
renderAssignments();
