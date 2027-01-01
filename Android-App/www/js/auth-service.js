import { SecureStorage } from "@aparajita/capacitor-secure-storage";
import { Capacitor } from "@capacitor/core";

const API_BASE = "https://kokobeads-api-dkoq.onrender.com/api";
const TOKEN_KEY = "kokobeadsCustomerToken";
const USER_KEY = "kokobeadsUser";

const isNative = Capacitor.isNativePlatform();

const Auth = {

    async saveSession(token, customer) {
        if (!token || !customer) {
            throw new Error("Invalid authentication response.");
        }

        if (isNative) {
            await SecureStorage.setItem(TOKEN_KEY, token);
        } else {
            sessionStorage.setItem(TOKEN_KEY, token);
        }

        localStorage.setItem(USER_KEY, JSON.stringify(customer));
    },

    async getToken() {
        if (isNative) {
            return await SecureStorage.getItem(TOKEN_KEY);
        }

        return sessionStorage.getItem(TOKEN_KEY);
    },

    async getUser() {
        try {
            return JSON.parse(localStorage.getItem(USER_KEY) || "null");
        } catch {
            return null;
        }
    },

    async removeSession() {
        if (isNative) {
            await SecureStorage.removeItem(TOKEN_KEY);
        } else {
            sessionStorage.removeItem(TOKEN_KEY);
        }

        localStorage.removeItem(USER_KEY);
    },

    async request(endpoint, options = {}) {
        const token = await this.getToken();

        const headers = {
            "Content-Type": "application/json",
            "X-Kokobeads-Client": "android",
            ...(options.headers || {})
        };

        if (token) {
            headers.Authorization = `Bearer ${token}`;
        }

        const response = await fetch(`${API_BASE}${endpoint}`, {
            ...options,
            headers,
            credentials: "omit"
        });

        let result;

        try {
            result = await response.json();
        } catch {
            throw new Error("The server returned an invalid response. Please try again.");
        }

        if (!response.ok) {
            throw new Error(result.message || "Something went wrong.");
        }

        return result;
    },

    async login(email, password) {
        const result = await this.request("/customers/login", {
            method: "POST",
            body: JSON.stringify({ email, password })
        });

        await this.saveSession(result.token, result.customer);

        return result;
    },

    async register(customer) {
        const result = await this.request("/customers/register", {
            method: "POST",
            body: JSON.stringify(customer)
        });

        await this.saveSession(result.token, result.customer);

        return result;
    },

    async logout() {
        try {
            await this.request("/customers/logout", {
                method: "POST"
            });
        } finally {
            await this.removeSession();
        }
    },

    async getProfile() {
        return await this.request("/customers/me");
    }
};

window.KokobeadsAuth = Auth;
