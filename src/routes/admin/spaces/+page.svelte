<script lang="ts">
  import { goto } from '$app/navigation';
  import { UpdateParkingSpace, type ParkingSpaceUpdate } from '$lib/Api';

  export let data;

  type Space = (typeof data.spaces)[number];
  type Filter = 'all' | 'active' | 'inactive';

  let filter: Filter = 'all';
  let search = '';
  let saving = new Set<string>();
  let message = '';

  $: spaces = data.spaces;
  $: activeCount = spaces.filter(s => s.isActive).length;
  $: chargerCount = spaces.filter(s => s.isActive && s.hasCharger).length;
  $: visible = spaces.filter(s =>
    (filter === 'all' || (filter === 'active') === s.isActive) &&
    s.label.toLowerCase().includes(search.trim().toLowerCase())
  );

  const changeLocation = (event: Event) => {
    const id = (event.currentTarget as HTMLSelectElement).value;
    goto(`?location=${encodeURIComponent(id)}`, { replaceState: true, noScroll: true });
  };

  async function save(space: Space, update: ParkingSpaceUpdate) {
    const previous = { ...space };
    Object.assign(space, update);
    spaces = spaces;
    saving = new Set(saving).add(space.id);
    message = '';

    const ok = await UpdateParkingSpace(fetch, space.id, update);
    if (!ok) {
      Object.assign(space, previous);
      spaces = spaces;
      message = `Kunne ikke lagre ${space.label}. Prøv igjen.`;
    }
    saving.delete(space.id);
    saving = saving;
  }

  function toggleActive(space: Space, event: Event) {
    if (space.isActive && space.upcomingBookings > 0) {
      const ok = confirm(`${space.label} har ${space.upcomingBookings} kommende ${space.upcomingBookings === 1 ? 'booking' : 'bookinger'}. De beholdes, men plassen blir ikke tildelt nye bookinger. Deaktivere likevel?`);
      if (!ok) {
        (event.currentTarget as HTMLInputElement).checked = true;
        return;
      }
    }
    save(space, { isActive: !space.isActive });
  }

  function changeOrder(space: Space, event: Event) {
    const input = event.currentTarget as HTMLInputElement;
    const value = Number(input.value);
    if (!Number.isInteger(value) || value < 0) {
      input.value = String(space.sortOrder);
      return;
    }
    if (value !== space.sortOrder) save(space, { sortOrder: value });
  }
</script>

<section>
  <h2>Administrer parkeringsplasser</h2>

  <div class="toolbar">
    {#if data.locations.length > 1}
      <label class="field">
        <span>Lokasjon</span>
        <select value={data.locationId} on:change={changeLocation}>
          {#each data.locations as option (option.id)}
            <option value={option.id}>{option.name}</option>
          {/each}
        </select>
      </label>
    {/if}
    <label class="field">
      <span>Vis</span>
      <select bind:value={filter}>
        <option value="all">Alle</option>
        <option value="active">Aktive</option>
        <option value="inactive">Inaktive</option>
      </select>
    </label>
    <label class="field">
      <span>Søk</span>
      <input type="search" bind:value={search} placeholder="F.eks. P03" />
    </label>
  </div>

  <p class="summary">{activeCount} aktive plasser, {chargerCount} med lader. Lavest rekkefølge tildeles først.</p>

  {#if message}
    <p class="error" role="alert">{message}</p>
  {/if}

  <ul class="spaces">
    {#each visible as space (space.id)}
      <li class:inactive={!space.isActive} aria-busy={saving.has(space.id)}>
        <div class="label">
          <strong>{space.label}</strong>
          {#if space.upcomingBookings > 0}
            <span class="bookings">{space.upcomingBookings} kommende</span>
          {/if}
        </div>
        <div class="controls">
          <label class="toggle">
            <input type="checkbox" checked={space.isActive} on:change={(event) => toggleActive(space, event)} />
            Aktiv
          </label>
          <label class="toggle">
            <input type="checkbox" checked={space.hasCharger} on:change={() => save(space, { hasCharger: !space.hasCharger })} />
            Lader
          </label>
          <label class="order">
            <span>Rekkefølge</span>
            <input type="number" min="0" step="1" inputmode="numeric" value={space.sortOrder} on:change={(event) => changeOrder(space, event)} />
          </label>
        </div>
      </li>
    {:else}
      <li class="empty">Ingen plasser</li>
    {/each}
  </ul>
</section>

<style>
  section {
    display: flex;
    flex-direction: column;
    gap: 16px;
    padding-bottom: 5rem;
    color: var(--neutral-70);
    pointer-events: auto;
  }

  h2 {
    margin: 0;
    font-size: 20px;
    font-weight: 700;
  }

  .toolbar {
    display: flex;
    flex-wrap: wrap;
    gap: 12px 16px;
  }

  .field {
    display: flex;
    flex-direction: column;
    gap: 4px;
    font-size: 15px;
    flex: 1 1 140px;
  }

  select, input[type="search"], input[type="number"] {
    min-height: 44px;
    padding: 0 10px;
    font-size: 17px;
    border-radius: 5px;
    border: 1px solid var(--neutral-40);
    background: var(--neutral-30);
    color: var(--neutral-100);
    box-sizing: border-box;
  }

  .summary, .error {
    margin: 0;
    font-size: 15px;
  }

  .error {
    color: var(--error);
  }

  .spaces {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .spaces li {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 8px 16px;
    padding: 10px 14px;
    border-radius: 5px;
    background: var(--neutral-30);
    color: var(--neutral-100);
    text-shadow: none;
  }

  .spaces li.inactive {
    opacity: 0.6;
  }

  .spaces li[aria-busy="true"] {
    opacity: 0.5;
  }

  .label {
    display: flex;
    align-items: baseline;
    gap: 10px;
    font-size: 18px;
  }

  .bookings {
    font-size: 14px;
    color: var(--neutral-70);
  }

  .controls {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px 18px;
  }

  .toggle {
    display: flex;
    align-items: center;
    gap: 8px;
    min-height: 44px;
    font-size: 17px;
    cursor: pointer;
  }

  .toggle input {
    width: 22px;
    height: 22px;
    margin: 0;
    transform: none;
  }

  .order {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 15px;
    color: var(--neutral-70);
  }

  .order input {
    width: 5.5em;
  }

  .empty {
    justify-content: center;
    color: var(--neutral-70);
  }
</style>
