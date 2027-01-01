<template>
    <div class="py-8 max-w-md mx-auto">
        <div class="text-center mb-8">
            <h1 class="text-4xl font-semibold text-gray-800 mb-2">
                Create Account
            </h1>
            <p class="text-gray-600">Start tracking your reading journey</p>
        </div>

        <div class="card p-8">
            <form @submit.prevent="handleRegister">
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
                        placeholder="At least 8 characters"
                        required
                        minlength="8"
                        class="w-full px-4 py-3 border border-gray-300 rounded focus:outline-none focus:border-primary"
                    />
                </div>

                <div class="mb-6">
                    <label
                        for="confirmPassword"
                        class="block text-gray-700 font-medium mb-2"
                        >Confirm Password</label
                    >
                    <input
                        type="password"
                        id="confirmPassword"
                        v-model="confirmPassword"
                        placeholder="Repeat your password"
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
                    {{ submitting ? "Creating account..." : "Register" }}
                </button>
            </form>

            <p class="text-center text-gray-600 mt-6">
                Already have an account?
                <router-link
                    to="/login"
                    class="text-primary hover:text-primary-hover font-medium"
                >
                    Log In
                </router-link>
            </p>
        </div>
    </div>
</template>

<script setup>
import { ref } from "vue";
import { useRouter } from "vue-router";
import { useAuthStore } from "../stores/auth";

const router = useRouter();
const auth = useAuthStore();

const email = ref("");
const password = ref("");
const confirmPassword = ref("");
const error = ref(null);
const submitting = ref(false);

const handleRegister = async () => {
    error.value = null;

    if (password.value !== confirmPassword.value) {
        error.value = "Passwords do not match.";
        return;
    }

    submitting.value = true;

    try {
        await auth.register(email.value, password.value);
        router.push("/");
    } catch (err) {
        error.value =
            err.response?.data?.error ||
            "Failed to create account. Please try again.";
    } finally {
        submitting.value = false;
    }
};
</script>