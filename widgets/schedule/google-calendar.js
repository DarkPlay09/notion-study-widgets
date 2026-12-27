
import { GOOGLE_CONFIG } from './config.js';

class GoogleCalendarService {
    constructor() {
        this.calendarId = GOOGLE_CONFIG.calendarId;
        this.tokenClient = null;
        this.accessToken = null;
        this.expiresAt = 0;
    }

    initialize() {
        if (!window.google?.accounts?.oauth2) {
            throw new Error(
                'Google Identity Services est indisponible.'
            );
        }

        this.tokenClient =
            google.accounts.oauth2.initTokenClient({
                client_id: GOOGLE_CONFIG.clientId,
                scope: GOOGLE_CONFIG.scope,
                callback: () => {}
            });
    }

    isConnected() {
        return Boolean(this.accessToken)
            && Date.now() < this.expiresAt;
    }

    connect() {
        if (!this.tokenClient) {
            this.initialize();
        }

        return new Promise((resolve, reject) => {
            this.tokenClient.callback = response => {
                if (response.error) {
                    reject(new Error(
                        response.error_description ||
                        response.error
                    ));

                    return;
                }

                this.accessToken = response.access_token;

                this.expiresAt = Date.now() +
                    Number(response.expires_in) * 1000 -
                    30000;

                resolve(response);
            };

            this.tokenClient.error_callback = error => {
                reject(new Error(
                    error.type || 'Connexion Google impossible.'
                ));
            };

            this.tokenClient.requestAccessToken({
                prompt: ''
            });
        });
    }

    disconnect() {
        const token = this.accessToken;

        this.accessToken = null;
        this.expiresAt = 0;

        if (token) {
            google.accounts.oauth2.revoke(
                token,
                () => {}
            );
        }
    }

    async request(path, options = {}) {
        if (!this.isConnected()) {
            throw new Error(
                'Reconnecte-toi à Google Agenda.'
            );
        }

        const response = await fetch(
            `${GOOGLE_CONFIG.apiUrl}${path}`,
            {
                ...options,

                headers: {
                    ...options.headers,
                    Authorization:
                        `Bearer ${this.accessToken}`,
                    'Content-Type': 'application/json'
                }
            }
        );

        if (response.status === 401) {
            this.accessToken = null;
            this.expiresAt = 0;

            throw new Error(
                'Session expirée. Reconnecte-toi à Google.'
            );
        }

        if (!response.ok) {
            const error = await response
                .json()
                .catch(() => null);

            const failure = new Error(error?.error?.message || `Erreur Google API : ${response.status}`);
            failure.status = response.status;
            throw failure;
        }

        if (response.status === 204) {
            return null;
        }

        return response.json();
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

    async getEvents(startDate, endDate) {
        const events = [];

        let pageToken = null;

        do {
            const params = new URLSearchParams({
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
                `${this.getCalendarPath()}?${params}`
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
            this.getCalendarPath(),
            {
                method: 'POST',
                body: JSON.stringify(event)
            }
        );
    }

    async updateEvent(eventId, changes, etag = null) {
        return this.request(
            `${this.getCalendarPath()}/` +
            encodeURIComponent(eventId),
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
