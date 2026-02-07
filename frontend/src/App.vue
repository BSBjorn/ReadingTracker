<template>
    <div id="app" class="min-h-screen bg-white">
        <header class="bg-gray-50 text-gray-600">
            <nav class="max-w-7xl mx-auto px-4 py-4">
                <div class="flex gap-8">
                    <RouterLink
                        to="/"
                        class="px-6 py-2 rounded hover:bg-gray-300 transition-colors"
                        active-class="border-1 border-gray-100 text-gray-800 bg-gradient-to-b from-gray-100 to-sky-100"
                    >
                        <LayoutDashboard
                            :size="18"
                            class="inline mr-2 color-inherit"
                        />Dashboard
                    </RouterLink>
                    <RouterLink
                        to="/books"
                        class="px-6 py-2 rounded hover:bg-gray-300 transition-colors"
                        active-class="border-1 border-gray-100 text-gray-800 bg-gradient-to-b from-gray-100 to-sky-100"
                    >
                        <LibraryBig
                            :size="18"
                            class="inline mr-2 color-inherit"
                        />
                        My Books
                    </RouterLink>
                    <RouterLink
                        to="/add-book"
                        class="px-6 py-2 rounded hover:bg-gray-300 transition-colors"
                        active-class="border-1 border-gray-100 text-gray-800 bg-gradient-to-b from-gray-100 to-sky-100"
                    >
                        <BookSearch
                            :size="18"
                            class="inline mr-2 color-inherit"
                        />
                        Add Book
                    </RouterLink>
                </div>
            </nav>
        </header>
        <main class="max-w-7xl mx-auto px-4 py-8">
            <RouterView />
        </main>
    </div>
</template>

<script setup>
import { LayoutDashboard, LibraryBig, BookSearch } from "lucide-vue-next";
// No logic needed for App.vue
</script>
