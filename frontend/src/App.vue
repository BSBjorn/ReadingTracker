<template>
    <div id="app" class="min-h-screen bg-stone-50 md:grid grid-cols-12">
        <header class="bg-stone-100 text-gray-600 md:col-span-2 lg:col-span-3">
            <nav
                class="w-full p-4 sticky top-0 md:min-h-svh grid place-content-center"
            >
                <div
                    class="flex md:flex-col justify-around gap-4 md:gap-16 w-full"
                >
                    <template v-if="auth.isAuthenticated">
                        <RouterLink
                            to="/"
                            class="px-6 py-2 rounded hover:text-indigo-500 transition flex items-center"
                            active-class="text-indigo-400 bg-white shadow-glow"
                        >
                            <LayoutDashboard
                                :size="18"
                                class="inline lg:mr-2 color-inherit"
                            /><span class="hidden lg:block"
                                >Dashboard</span
                            >
                        </RouterLink>
                        <RouterLink
                            to="/books"
                            class="px-6 py-2 rounded hover:text-indigo-500 transition flex items-center"
                            active-class="text-indigo-400 bg-white shadow-glow"
                        >
                            <LibraryBig
                                :size="18"
                                class="inline lg:mr-2 color-inherit"
                            />
                            <span class="hidden lg:block">My Books</span>
                        </RouterLink>
                        <RouterLink
                            to="/add-book"
                            class="px-6 py-2 rounded hover:text-indigo-500 transition flex items-center"
                            active-class="text-indigo-400 bg-white shadow-glow"
                        >
                            <BookSearch
                                :size="18"
                                class="inline lg:mr-2 color-inherit"
                            />
                            <span class="hidden lg:block">Add Book</span>
                        </RouterLink>
                    </template>
                    <button
                        v-if="auth.isAuthenticated"
                        @click="handleLogout"
                        class="px-6 py-2 rounded hover:text-indigo-500 transition flex items-center"
                        title="Log out"
                    >
                        <LogOut :size="18" class="inline lg:mr-2 color-inherit" />
                        <span class="hidden lg:block">Log Out</span>
                    </button>
                </div>
            </nav>
        </header>
        <main class="md:col-span-10 lg:col-span-9 px-10 py-8">
            <RouterView />
        </main>
    </div>
</template>

<script setup>
import {
    LayoutDashboard,
    LibraryBig,
    BookSearch,
    LogOut,
} from "lucide-vue-next";
import { useRouter } from "vue-router";
import { useAuthStore } from "./stores/auth";

const router = useRouter();
const auth = useAuthStore();

const handleLogout = () => {
    auth.logout();
    router.push("/login");
};
</script>