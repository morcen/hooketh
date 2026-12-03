<script setup>
import { useId } from 'vue';
import Modal from './Modal.vue';

const emit = defineEmits(['close']);

defineProps({
    show: {
        type: Boolean,
        default: false,
    },
    maxWidth: {
        type: String,
        default: '2xl',
    },
    closeable: {
        type: Boolean,
        default: true,
    },
});

const close = () => {
    emit('close');
};

// Gives the <dialog> an accessible name via aria-labelledby, so assistive
// tech (and role-based lookups like getByRole('dialog', { name })) can
// identify the modal by its title.
const titleId = useId();
</script>

<template>
    <Modal
        :show="show"
        :max-width="maxWidth"
        :closeable="closeable"
        :aria-labelledby="titleId"
        @close="close"
    >
        <div class="px-6 py-4">
            <h2 :id="titleId" class="text-lg font-medium text-gray-900 dark:text-white">
                <slot name="title" />
            </h2>

            <div class="mt-4 text-sm text-gray-600 dark:text-gray-400">
                <slot name="content" />
            </div>
        </div>

        <div class="flex flex-row justify-end px-6 py-4 bg-gray-100 dark:bg-gray-700 text-end">
            <slot name="footer" />
        </div>
    </Modal>
</template>
