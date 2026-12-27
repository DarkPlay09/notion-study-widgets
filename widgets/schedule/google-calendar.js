import { GOOGLE_CONFIG } from './config.js';

const key = 'notion-study-api.device.v1';
class GoogleCalendarService {
    constructor() {
        this.calendarId = 'primary';
        this.persistent = true;
        try { this.session = localStorage.getItem(key); }
        catch { this.persistent = false; }
    }

    isConnected() { return Boolean(this.session); }

    save(value) {
        this.session = value;
        try {
            if (value) localStorage.setItem(key, value);
            else localStorage.removeItem(key);
            this.persistent = localStorage.getItem(key) === value;
        } catch { this.persistent = false; }
    }

    async connect(code) {
        if (!/^[\w-]{43}$/.test(code)) throw Error('Colle le code complet.');
        const response = await fetch(GOOGLE_CONFIG.apiUrl + '/pair', {
            method:'POST', headers:{'Content-Type':'application/json'},
            body: JSON.stringify({code}), redirect:'error'
        });
        if (!response.ok) throw Error('Code invalide, expiré ou déjà utilisé. Recommence dans Firefox.');
        const {session} = await response.json();
        this.save(session);
    }

    async disconnect() {
        try { await this.request('/logout', {method:'POST'}); }
        finally { this.save(null); }
    }

    async request(path, options = {}) {
        if (!this.session) throw Error('Associe à nouveau ce widget.');
        const session = this.session;
        const response = await fetch(GOOGLE_CONFIG.apiUrl + path, {
            ...options, redirect:'error', credentials:'omit',
            headers:{...options.headers, Authorization:'Bearer '+session,'Content-Type':'application/json'}
        });
        if (session !== this.session) throw Error('Session modifiée.');
        if (response.status === 401) {
            this.save(null);
            throw Error('Session expirée. Associe à nouveau ce widget.');
        }
        if (!response.ok) {
            const error = await response.json().catch(()=>null);
            const failure = Error(error?.error?.message || 'Erreur Agenda '+response.status);
            failure.status = response.status;
            throw failure;
        }
        return response.status === 204 ? null : response.json();
    }

    async listCalendars() {
        const items=[]; let token;
        do { const p=new URLSearchParams({minAccessRole:'reader'}); if(token)p.set('pageToken',token); const r=await this.request('/users/me/calendarList?'+p); items.push(...(r.items||[])); token=r.nextPageToken; } while(token);
        return items;
    }
    getCalendarPath() {
        const calendarId = encodeURIComponent(
            this.calendarId
        );

        return `/calendars/${calendarId}/events`;
    }

    async getLabels() {
        const path = '/calendars/' + encodeURIComponent(this.calendarId);
        const info = await this.request(path);
        return info.labelProperties?.eventLabels || [];
    }

    async getEvents(startDate, endDate, labels = false) {
        const path = this.getCalendarPath();
        const events = [];

        let pageToken = null;

        do {
            const params = new URLSearchParams({
                ...(labels ? {eventLabelVersion: "1"} : {}),
                timeMin: startDate.toISOString(),
                timeMax: endDate.toISOString(),
                singleEvents: 'true',
                orderBy: 'startTime',
                showDeleted: 'false',
                timeZone: GOOGLE_CONFIG.timeZone,
                maxResults: '250'
            });

            if (pageToken) {
                params.set('pageToken', pageToken);
            }

            const response = await this.request(
                `${path}?${params}`
            );

            events.push(...(response.items || []));

            pageToken = response.nextPageToken || null;

        } while (pageToken);

        return events;
    }

    async getEvent(eventId) {
        return this.request(
            `${this.getCalendarPath()}/` +
            encodeURIComponent(eventId)
        );
    }

    async createEvent(event) {
        return this.request(
            this.getCalendarPath() + ('eventLabelId' in event ? '?eventLabelVersion=1' : ''),
            {
                method: 'POST',
                body: JSON.stringify(event)
            }
        );
    }

    async updateEvent(eventId, changes, etag = null) {
        return this.request(
            `${this.getCalendarPath()}/` +
            encodeURIComponent(eventId) + ('eventLabelId' in changes ? '?eventLabelVersion=1' : ''),
            {
                method: 'PATCH',

                headers: etag
                    ? { 'If-Match': etag }
                    : {},

                body: JSON.stringify(changes)
            }
        );
    }

    async deleteEvent(eventId, etag = null) {
        return this.request(
            `${this.getCalendarPath()}/` +
            encodeURIComponent(eventId),
            {
                method: 'DELETE',

                headers: etag
                    ? { 'If-Match': etag }
                    : {}
            }
        );
    }
}

export const googleCalendar =
    new GoogleCalendarService();
