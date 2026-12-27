<!-- A new secret code, pressed twice so that it is sure. done(): the code, or nothing if it was given up. -->
<script lang="ts">
  import Keypad from './Keypad.svelte';

  let { name, done }: { name: string; done: (code: string) => void } = $props();
  let code = $state(''),
    first = $state(''),
    differs = $state(false);

  function full() {
    if (code === first) return done(code);
    differs = !!first;
    first = first ? '' : code;
    code = '';
  }
</script>

<dialog
  class="flagd"
  id="codes"
  aria-label="קוד סודי חדש"
  {@attach (el: HTMLDialogElement) => el.showModal()}
  onclose={() => done('')}
>
  <h2>🔑 {first ? 'ועוד פעם אותו קוד' : `קוד חדש של ${name}`}</h2>
  <Keypad bind:code {full} />
  <div class="fb" role="status">{differs ? 'הקודים לא היו אותו דבר. מתחילים שוב 🙂' : ''}</div>
  <button class="btn2 alt" onclick={() => done('')}>ביטול</button>
</dialog>
