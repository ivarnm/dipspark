<script lang="ts">
  import { signOut } from "@auth/sveltekit/client"
	import { location, user } from '$lib/stores/stores';
	import DropdownMenu from "$lib/components/DropdownMenu.svelte";
	import { goto } from "$app/navigation";
	import { infoPageFor } from "$lib/constants";
</script>

<DropdownMenu>
  <img slot="icon" src="{$user.image}" alt="User avatar" />
  
  <div slot="dropdown">
    {#if $location}
      <button on:click={() => goto('/location')}>
        <svg width="24px" height="24px" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M12 21C12 21 19 14.5 19 9.5C19 5.63401 15.866 2.5 12 2.5C8.13401 2.5 5 5.63401 5 9.5C5 14.5 12 21 12 21Z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
          <circle cx="12" cy="9.5" r="2.5" stroke="currentColor" stroke-width="2"/>
        </svg>
        <span>Bytt lokasjon</span>
      </button>
    {/if}
    <button on:click={() => goto(infoPageFor($location?.id))}>
      <svg width="24px" height="24px" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="2"/>
        <path d="M12 11V16" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
        <circle cx="12" cy="8" r="1.2" fill="currentColor"/>
      </svg>
      <span>Info</span>
    </button>
    {#if $user.isAdmin}
      <button on:click={() => goto('/admin/spaces')}>
        <svg width="24px" height="24px" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect x="3" y="3" width="18" height="18" rx="3" stroke="currentColor" stroke-width="2"/>
          <path d="M9.5 17V7H13C14.6569 7 16 8.34315 16 10C16 11.6569 14.6569 13 13 13H9.5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
        <span>Plasser</span>
      </button>
      <button on:click={() => goto('/admin/statistics')}>
        <svg width="21" height="17" viewBox="0 0 21 17" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M1.97998 15.6667H19.98" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
          <path d="M1.97998 11.6667L6.97998 5.66675L12.98 8.66675L19.98 1.66675" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
          <path d="M19.98 6.66675V1.66675H14.98" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>                  
        <span>Statistikk</span>
      </button>
    {/if}
    <button on:click={async () => await signOut()}>
      <svg width="24px" height="24px" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M14 20H6C4.89543 20 4 19.1046 4 18L4 6C4 4.89543 4.89543 4 6 4H14M10 12H21M21 12L18 15M21 12L18 9" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>
      <span>Logg ut</span>
    </button>
  </div>
</DropdownMenu>

<style>
  img {
    width: 100%;
    height: 100%;
    object-fit: cover; 
    border-radius: 50%;
  }
</style>
