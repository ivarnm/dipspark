<script lang="ts">
  // Large and centred on the login page, small in the header elsewhere
  export let large = false;
</script>

<a href="/" class:large>DIPS Park</a>

<style>
  a {
    margin: 0;
    padding: 0;
    font-size: 28px;
    line-height: 1.1;
    font-weight: 700;
    color: var(--neutral-70);
    text-decoration: none;
  }

  a.large {
    font-size: 40px;
  }

  :global(.halloween-theme) a {
    font-family: 'Creepster', cursive;
  }

  :global(.starwars-theme) a {
    color: var(--primary-70);
    font-weight: 900;
    text-transform: uppercase;
    letter-spacing: 0.08em;
  }
</style>
