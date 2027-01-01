<template>
    <div class="py-8">
        <div v-if="loading" class="text-center py-12 text-gray-600 text-lg">
            Loading book...
        </div>

        <div v-else-if="error" class="bg-red-50 text-red-600 p-6 rounded-lg">
            {{ error }}
        </div>

        <div v-else-if="book">
            <!-- Book Header -->
            <div class="card p-8 mb-8">
                <div class="flex flex-col md:flex-row gap-6">
                    <img
                        v-if="book.cover_url"
                        :src="book.cover_url"
                        :alt="book.title"
                        class="w-40 h-60 object-cover rounded shadow"
                    />
                    <div
                        v-else
                        class="w-40 h-60 flex items-center justify-center text-6xl bg-gradient-to-br from-purple-500 to-purple-700 rounded shadow"
                    >
                        📚
                    </div>

                    <div class="flex-1">
                        <h1 class="text-3xl font-semibold text-gray-800 mb-2">
                            {{ book.title }}
                        </h1>
                        <p class="text-gray-600 text-lg mb-1">
                            {{ book.author || "Unknown Author" }}
                        </p>
                        <p class="text-gray-500 mb-4">
                            {{
                                book.pages
                                    ? `${book.pages} pages`
                                    : "Pages unknown"
                            }}
                        </p>

                        <div
                            v-if="book.genres && book.genres.length > 0"
                            class="flex flex-wrap gap-2 mb-4"
                        >
                            <span
                                v-for="genre in book.genres"
                                :key="genre"
                                class="bg-blue-50 text-blue-600 text-sm px-3 py-1 rounded-full"
                            >
                                {{ genre }}
                            </span>
                        </div>

                        <div class="flex gap-3">
                            <router-link
                                :to="`/edit-book/${book.id}`"
                                class="button secondary"
                            >
                                ✏️ Edit Book
                            </router-link>
                            <button
                                v-if="!activeSession"
                                @click="startSession"
                                class="button primary"
                            >
                                📖 Start Reading
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            <!-- Active Session / Progress (G3) -->
            <div v-if="activeSession" class="card p-8 mb-8">
                <h2 class="text-2xl font-semibold text-gray-800 mb-4">
                    Currently Reading
                </h2>

                <div class="mb-4">
                    <div class="flex justify-between text-sm text-gray-600 mb-1">
                        <span>Progress</span>
                        <span v-if="book.pages">
                            {{ activeSession.current_page || 0 }} /
                            {{ book.pages }} pages
                        </span>
                        <span v-else>
                            {{ activeSession.current_page || 0 }} pages read
                        </span>
                    </div>
                    <div
                        v-if="book.pages"
                        class="w-full bg-gray-200 rounded-full h-3"
                    >
                        <div
                            class="bg-primary h-3 rounded-full transition-all"
                            :style="{
                                width: progressPercent + '%',
                            }"
                        ></div>
                    </div>
                </div>

                <div
                    v-if="activeSession.start_date"
                    class="text-gray-600 mb-4"
                >
                    📅 Started: {{ formatDate(activeSession.start_date) }}
                </div>

                <form
                    @submit.prevent="updateProgress"
                    class="flex flex-wrap gap-3 items-end"
                >
                    <div class="flex-1 min-w-48">
                        <label
                            for="currentPage"
                            class="block text-gray-700 font-medium mb-2"
                            >Current page</label
                        >
                        <input
                            type="number"
                            id="currentPage"
                            v-model.number="progressInput"
                            :min="0"
                            :max="book.pages || undefined"
                            class="w-full px-4 py-3 border border-gray-300 rounded focus:outline-none focus:border-primary"
                        />
                    </div>
                    <button
                        type="submit"
                        :disabled="savingProgress"
                        class="bg-primary hover:bg-primary-hover text-white px-6 py-3 rounded transition-colors disabled:opacity-60"
                    >
                        {{ savingProgress ? "Saving..." : "💾 Save Progress" }}
                    </button>
                    <button
                        type="button"
                        @click="finishSession"
                        :disabled="finishing"
                        class="bg-green-600 hover:bg-green-700 text-white px-6 py-3 rounded transition-colors disabled:opacity-60"
                    >
                        {{ finishing ? "Finishing..." : "✅ Mark Finished" }}
                    </button>
                </form>

                <div v-if="progressError" class="text-red-600 mt-3">
                    {{ progressError }}
                </div>
            </div>

            <!-- Reading History (G1 - multiple sessions) -->
            <div class="card p-8">
                <h2 class="text-2xl font-semibold text-gray-800 mb-4">
                    Reading History ({{ sessions.length }}
                    {{ sessions.length === 1 ? "session" : "sessions" }})
                </h2>

                <div v-if="sessions.length === 0" class="text-gray-600">
                    No reading sessions yet. Start reading to track your
                    progress!
                </div>

                <div v-else class="space-y-4">
                    <div
                        v-for="session in sessions"
                        :key="session.id"
                        class="border border-gray-200 rounded-lg p-4 flex flex-wrap items-center justify-between gap-4"
                    >
                        <div>
                            <div class="flex items-center gap-2 mb-1">
                                <span
                                    class="text-xs px-2 py-1 rounded-full"
                                    :class="statusClass(session.status)"
                                >
                                    {{ statusLabel(session.status) }}
                                </span>
                                <span
                                    v-if="session.current_page"
                                    class="text-sm text-gray-600"
                                >
                                    Reached page {{ session.current_page }}
                                </span>
                            </div>
                            <div class="text-gray-600 text-sm">
                                <span v-if="session.start_date">
                                    📅 {{ formatDate(session.start_date) }}
                                </span>
                                <span
                                    v-if="session.finish_date"
                                    class="ml-3"
                                >
                                    ✅ {{ formatDate(session.finish_date) }}
                                </span>
                                <span
                                    v-if="
                                        session.start_date &&
                                        session.finish_date
                                    "
                                    class="ml-3 text-gray-400"
                                >
                                    ({{ sessionDays(session) }} days)
                                </span>
                            </div>
                        </div>

                        <div class="flex gap-2">
                            <button
                                v-if="
                                    session.status === 'abandoned' &&
                                    !activeSession
                                "
                                @click="resumeSession(session)"
                                class="text-sm bg-primary hover:bg-primary-hover text-white px-4 py-2 rounded transition-colors"
                            >
                                Resume
                            </button>
                            <button
                                v-if="session.status === 'reading'"
                                @click="abandonSession(session)"
                                class="text-sm bg-gray-200 hover:bg-gray-300 text-gray-800 px-4 py-2 rounded transition-colors"
                            >
                                Abandon
                            </button>
                            <button
                                @click="deleteSession(session)"
                                class="text-sm text-red-600 hover:text-red-800 px-2 py-2"
                                title="Delete session"
                            >
                                🗑️
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </div>
</template>

<script setup>
import { ref, computed, onMounted } from "vue";
import { useRoute, useRouter } from "vue-router";
import { bookApi, sessionApi } from "../services/api";

const route = useRoute();
const router = useRouter();

const book = ref(null);
const sessions = ref([]);
const loading = ref(true);
const error = ref(null);

const progressInput = ref(0);
const savingProgress = ref(false);
const finishing = ref(false);
const progressError = ref(null);

const activeSession = computed(() =>
    sessions.value.find((s) => s.status === "reading"),
);

const progressPercent = computed(() => {
    if (!book.value?.pages || !activeSession.value?.current_page) return 0;
    return Math.min(
        100,
        Math.round((activeSession.value.current_page / book.value.pages) * 100),
    );
});

const fetchBook = async () => {
    loading.value = true;
    error.value = null;

    try {
        const response = await bookApi.getOne(route.params.id);
        book.value = response.data;
        sessions.value = response.data.sessions || [];

        if (activeSession.value) {
            progressInput.value = activeSession.value.current_page || 0;
        }
    } catch (err) {
        console.error("Error fetching book:", err);
        error.value = "Failed to load book. Please try again.";
    } finally {
        loading.value = false;
    }
};

const startSession = async () => {
    try {
        await sessionApi.create({ book_id: book.value.id });
        await fetchBook();
    } catch (err) {
        console.error("Error starting session:", err);
        alert(err.response?.data?.error || "Failed to start reading session.");
    }
};

const updateProgress = async () => {
    if (!activeSession.value) return;

    savingProgress.value = true;
    progressError.value = null;

    try {
        await sessionApi.updateProgress(
            activeSession.value.id,
            progressInput.value,
        );
        await fetchBook();
    } catch (err) {
        console.error("Error updating progress:", err);
        progressError.value =
            err.response?.data?.error || "Failed to save progress.";
    } finally {
        savingProgress.value = false;
    }
};

const finishSession = async () => {
    if (!activeSession.value) return;
    if (!confirm("Mark this book as finished?")) return;

    finishing.value = true;

    try {
        await sessionApi.update(activeSession.value.id, {
            status: "finished",
            current_page: progressInput.value || undefined,
        });
        await fetchBook();
    } catch (err) {
        console.error("Error finishing session:", err);
        alert(err.response?.data?.error || "Failed to finish session.");
    } finally {
        finishing.value = false;
    }
};

const resumeSession = async (session) => {
    try {
        await sessionApi.update(session.id, { status: "reading" });
        await fetchBook();
    } catch (err) {
        console.error("Error resuming session:", err);
        alert(err.response?.data?.error || "Failed to resume session.");
    }
};

const abandonSession = async (session) => {
    if (!confirm("Abandon this reading session?")) return;

    try {
        await sessionApi.update(session.id, { status: "abandoned" });
        await fetchBook();
    } catch (err) {
        console.error("Error abandoning session:", err);
        alert(err.response?.data?.error || "Failed to abandon session.");
    }
};

const deleteSession = async (session) => {
    if (!confirm("Delete this reading session? This cannot be undone."))
        return;

    try {
        await sessionApi.delete(session.id);
        await fetchBook();
    } catch (err) {
        console.error("Error deleting session:", err);
        alert("Failed to delete session.");
    }
};

const statusLabel = (status) => {
    const labels = {
        reading: "Reading",
        finished: "Finished",
        abandoned: "Abandoned",
    };
    return labels[status] || status;
};

const statusClass = (status) => {
    const classes = {
        reading: "bg-purple-100 text-purple-700",
        finished: "bg-green-100 text-green-700",
        abandoned: "bg-gray-100 text-gray-600",
    };
    return classes[status] || "bg-gray-100 text-gray-600";
};

const sessionDays = (session) => {
    if (!session.start_date || !session.finish_date) return "?";
    const start = new Date(session.start_date);
    const end = new Date(session.finish_date);
    return Math.round((end - start) / (1000 * 60 * 60 * 24));
};

const formatDate = (dateString) => {
    if (!dateString) return "";
    const date = new Date(dateString);
    return date.toLocaleDateString("nb-NO", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
    });
};

onMounted(() => {
    fetchBook();
});
</script>