<script lang="ts">
	import '../../../styles/shyGhost.scss';
	import ShyCharacter from '$lib/components/shy/ShyCharacter.svelte';
</script>

<ShyCharacter variant="shy-ghost">
	<div class="ghost">
		<div class="ghost-head">
			<div class="ghost-face">
				<div class="eyes-row">
					<div class="eye shy-eye left"></div>
					<div class="eye shy-eye right"></div>
				</div>
				<div class="mouth-row">
					<div class="cheek left"></div>
					<div class="mouth">
						<div class="mouth-top"></div>
						<div class="mouth-bottom"></div>
					</div>
					<div class="cheek right"></div>
				</div>
			</div>
		</div>
		<div class="ghost-body">
			<div class="ghost-hand hand-left shy-wave"></div>
			<div class="ghost-hand hand-right"></div>
			<div class="ghost-skirt">
				<div class="pleat down"></div>
				<div class="pleat up"></div>
				<div class="pleat down"></div>
				<div class="pleat up"></div>
				<div class="pleat down"></div>
			</div>
		</div>
	</div>
</ShyCharacter>
