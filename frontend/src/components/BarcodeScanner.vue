<template>
    <div class="barcode-scanner">
        <!-- Scanner Button -->
        <button
            v-if="!isScanning"
            @click="startScanning"
            class="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-3 rounded-lg transition-colors"
        >
            <Camera :size="20" />
            <span>Scan ISBN Barcode</span>
        </button>

        <!-- Scanner Modal -->
        <div
            v-if="isScanning"
            class="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4"
        >
            <div class="bg-white rounded-xl max-w-lg w-full overflow-hidden">
                <div class="p-4 border-b flex justify-between items-center">
                    <h3 class="text-lg font-semibold text-gray-800">
                        📷 Scan ISBN Barcode
                    </h3>
                    <button
                        @click="stopScanning"
                        class="text-gray-500 hover:text-gray-700 p-2"
                    >
                        <X :size="24" />
                    </button>
                </div>

                <div class="p-4">
                    <div
                        id="barcode-reader"
                        class="w-full rounded-lg overflow-hidden"
                    ></div>
                    <p class="text-center text-gray-600 text-sm mt-4">
                        Point your camera at the ISBN barcode on the book
                    </p>
                </div>

                <div v-if="error" class="px-4 pb-4">
                    <div class="bg-red-50 text-red-600 p-3 rounded-lg text-sm">
                        {{ error }}
                    </div>
                </div>
            </div>
        </div>
    </div>
</template>

<script setup>
import { ref, onUnmounted } from "vue";
import { Html5Qrcode } from "html5-qrcode";
import { Camera, X } from "lucide-vue-next";

const emit = defineEmits(["scanned"]);

const isScanning = ref(false);
const error = ref(null);
let html5QrCode = null;

const startScanning = async () => {
    isScanning.value = true;
    error.value = null;

    // Wait for DOM to update
    await new Promise((resolve) => setTimeout(resolve, 100));

    try {
        html5QrCode = new Html5Qrcode("barcode-reader");

        await html5QrCode.start(
            { facingMode: "environment" }, // Use back camera
            {
                fps: 10,
                qrbox: { width: 250, height: 150 },
                aspectRatio: 1.5,
            },
            (decodedText) => {
                // Success - ISBN found
                console.log("Scanned:", decodedText);

                // Check if it looks like an ISBN (10 or 13 digits)
                const cleaned = decodedText.replace(/[-\s]/g, "");
                if (/^(\d{10}|\d{13})$/.test(cleaned)) {
                    emit("scanned", cleaned);
                    stopScanning();
                } else {
                    error.value = `Invalid barcode: ${decodedText}. Please scan an ISBN barcode.`;
                }
            },
            (errorMessage) => {
                // Ignore scan errors (happens constantly while searching)
            }
        );
    } catch (err) {
        console.error("Scanner error:", err);
        if (err.toString().includes("Permission")) {
            error.value =
                "Camera permission denied. Please allow camera access and try again.";
        } else {
            error.value = "Failed to start camera. Please try again.";
        }
    }
};

const stopScanning = async () => {
    if (html5QrCode) {
        try {
            await html5QrCode.stop();
            html5QrCode.clear();
        } catch (err) {
            console.error("Error stopping scanner:", err);
        }
        html5QrCode = null;
    }
    isScanning.value = false;
};

onUnmounted(() => {
    stopScanning();
});
</script>

<style scoped>
:deep(#barcode-reader) {
    border: none !important;
}

:deep(#barcode-reader video) {
    border-radius: 0.5rem;
}

:deep(#barcode-reader__scan_region) {
    background: transparent !important;
}

:deep(#barcode-reader__dashboard_section_csr button) {
    background-color: #4f46e5 !important;
    border: none !important;
    padding: 0.5rem 1rem !important;
    border-radius: 0.5rem !important;
}
</style>
