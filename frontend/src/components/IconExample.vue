<script setup>
import {
  Book,
  BookOpen,
  Search,
  Plus,
  Edit,
  Trash2,
  BarChart3,
  Calendar,
  Star,
  TrendingUp,
  Home,
  Library
} from 'lucide-vue-next'
</script>

<template>
  <div class="p-8">
    <h1 class="text-2xl font-bold mb-6">Lucide Icons Example</h1>

    <div class="space-y-8">
      <!-- Basic Usage -->
      <section>
        <h2 class="text-xl font-semibold mb-4">Basic Icons</h2>
        <div class="flex gap-4 items-center">
          <Book :size="24" />
          <BookOpen :size="24" />
          <Search :size="24" />
          <Plus :size="24" />
          <Edit :size="24" />
          <Trash2 :size="24" />
        </div>
      </section>

      <!-- Sizes -->
      <section>
        <h2 class="text-xl font-semibold mb-4">Different Sizes</h2>
        <div class="flex gap-4 items-center">
          <Book :size="16" />
          <Book :size="24" />
          <Book :size="32" />
          <Book :size="48" />
        </div>
      </section>

      <!-- Colors with Tailwind -->
      <section>
        <h2 class="text-xl font-semibold mb-4">Colors (Tailwind)</h2>
        <div class="flex gap-4 items-center">
          <Star :size="24" class="text-blue-500" />
          <Star :size="24" class="text-green-500" />
          <Star :size="24" class="text-red-500" />
          <Star :size="24" class="text-yellow-500" />
          <Star :size="24" class="text-purple-500" />
        </div>
      </section>

      <!-- Stroke Width -->
      <section>
        <h2 class="text-xl font-semibold mb-4">Stroke Width</h2>
        <div class="flex gap-4 items-center">
          <TrendingUp :size="24" :stroke-width="1" />
          <TrendingUp :size="24" :stroke-width="1.5" />
          <TrendingUp :size="24" :stroke-width="2" />
          <TrendingUp :size="24" :stroke-width="2.5" />
          <TrendingUp :size="24" :stroke-width="3" />
        </div>
      </section>

      <!-- In Buttons -->
      <section>
        <h2 class="text-xl font-semibold mb-4">Icons in Buttons</h2>
        <div class="flex gap-4">
          <button class="flex items-center gap-2 px-4 py-2 bg-blue-500 text-white rounded-md hover:bg-blue-600">
            <Plus :size="20" />
            Add Book
          </button>
          <button class="flex items-center gap-2 px-4 py-2 bg-green-500 text-white rounded-md hover:bg-green-600">
            <Search :size="20" />
            Search
          </button>
          <button class="flex items-center gap-2 px-4 py-2 bg-red-500 text-white rounded-md hover:bg-red-600">
            <Trash2 :size="20" />
            Delete
          </button>
        </div>
      </section>

      <!-- Navigation Icons -->
      <section>
        <h2 class="text-xl font-semibold mb-4">Navigation Example</h2>
        <nav class="flex gap-6">
          <a href="#" class="flex items-center gap-2 text-gray-700 hover:text-blue-500">
            <Home :size="20" />
            Dashboard
          </a>
          <a href="#" class="flex items-center gap-2 text-gray-700 hover:text-blue-500">
            <Library :size="20" />
            Books
          </a>
          <a href="#" class="flex items-center gap-2 text-gray-700 hover:text-blue-500">
            <BarChart3 :size="20" />
            Statistics
          </a>
        </nav>
      </section>

      <!-- Usage Code Examples -->
      <section class="mt-8 p-4 bg-gray-100 rounded-lg">
        <h2 class="text-xl font-semibold mb-4">How to Use</h2>
        <div class="space-y-2 text-sm font-mono">
          <p>1. Import icons: import {{ '{' }} Book, Search {{ '}' }} from 'lucide-vue-next'</p>
          <p>2. Use in template: &lt;Book :size="24" /&gt;</p>
          <p>3. Customize with props: :size, :stroke-width, :color</p>
          <p>4. Style with Tailwind: class="text-blue-500"</p>
        </div>
      </section>
    </div>
  </div>
</template>
