<template>
    <div class="py-8 max-w-md mx-auto">
        <div class="text-center mb-8">
            <h1 class="text-4xl font-semibold text-gray-800 mb-2">
                Welcome Back
            </h1>
            <p class="text-gray-600">Log in to your reading tracker</p>
        </div>

        <div class="card p-8">
            <form @submit.prevent="handleLogin">
                <div class="mb-6">
                    <label
                        for="email"
                        class="block text-gray-700 font-medium mb-2"
                        >Email</label
                    >
                    <input
                        type="email"
                        id="email"
                        v-model="email"
                        placeholder="you@example.com"
                        required
                        class="w-full px-4 py-3 border border-gray-300 rounded focus:outline-none focus:border-primary"
                    />
                </div>

                <div class="mb-6">
                    <label
                        for="password"
                        class="block text-gray-700 font-medium mb-2"
                        >Password</label
                    >
                    <input
                        type="password"
                        id="password"
                        v-model="password"
                        placeholder="Your password"
                        required
                        class="w-full px-4 py-3 border border-gray-300 rounded focus:outline-none focus:border-primary"
                    />
                </div>

                <div
                    v-if="error"
                    class="bg-red-50 text-red-600 p-4 rounded mb-6"
                >
                    {{ error }}
                </div>

                <button
                    type="submit"
                    :disabled="submitting"
                    class="w-full bg-primary hover:bg-primary-hover text-white px-6 py-3 rounded transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
                >
                    {{ submitting ? "Logging in..." : "Log In" }}
                </button>
            </form>

            <p class="text-center text-gray-600 mt-6">
                Don't have an account?
                <router-link
                    to="/register"
                    class="text-primary hover:text-primary-hover font-medium"
                >
                    Register
                </router-link>
            </p>
        </div>
    </div>
</template>

<script setup>
import { ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useAuthStore } from "../stores/auth";

const route = useRoute();
const router = useRouter();
const auth = useAuthStore();

const email = ref("");
const password = ref("");
const error = ref(null);
const submitting = ref(false);

const handleLogin = async () => {
    error.value = null;
    submitting.value = true;

    try {
        await auth.login(email.value, password.value);
        const redirect = route.query.redirect;
        if (typeof redirect === "string" && redirect.startsWith("/") && !redirect.startsWith("//")) {
            router.push(redirect);
        } else {
            router.push({ name: "dashboard" });
        }
    } catch (err) {
        error.value =
            err.response?.data?.error ||
            "Failed to log in. Please check your credentials.";
    } finally {
        submitting.value = false;
    }
};
</script>