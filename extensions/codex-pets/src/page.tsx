/** @jsxImportSource songstress/ui/server */
// The Pets page, in the sidebar (the Library tab on a phone). The server
// entry draws it, so it is in every app, the phones' store builds too: a
// member chooses a pet, its size and whether it shows above the app, adds a
// pet of their own from its files, and removes one they added. Each control
// runs a command (commands.ts, upload.ts) and the page is drawn again.

import { songstress } from 'songstress/server'
import { Badge, Box, Button, Grid, HStack, ProseText, Section, Segmented, Sprite, Stack, Switch, Text, confirmed } from 'songstress/ui'
import { loadChoice } from './choice'
import { CELL, animation } from './format'
import { allPets, chosenPet, type Pet, type Prefs } from './pets'

const SIZES = [
  { value: 'small', title: 'Small' },
  { value: 'medium', title: 'Medium' },
  { value: 'large', title: 'Large' },
]

/** A folder for the next pet a member adds: new on each drawing, so two
 * uploads never share one. */
function newFolder(): string {
  return `pet-${Date.now().toString(36)}`
}

function PetCard({ pet, chosen }: { pet: Pet; chosen: boolean }) {
  return (
    <Box key={pet.id} variant="card" align="center" gap="small">
      <Sprite source={pet.source} frameWidth={CELL.width} frameHeight={CELL.height} {...animation('review')} description={`${pet.name}, looking your way`} />
      <HStack gap="small" align="center" justify="center">
        <Text style="heading">{pet.name}</Text>
        {chosen && <Badge text="Chosen" tone="accent" />}
        {pet.own && <Badge text="Yours" />}
      </HStack>
      {pet.description && (
        <Text style="caption" tone="muted" lines={3}>
          {pet.description}
        </Text>
      )}
      <HStack gap="small" justify="center">
        <Button
          title={chosen ? `${pet.name} is with you` : `Choose ${pet.name}`}
          icon={chosen ? 'check' : 'heart'}
          disabled={chosen}
          onPress={{ type: 'invoke', command: 'choose', input: { pet: pet.id } }}
        />
        {pet.own && (
          <Button
            title={`Remove ${pet.name}`}
            icon="trash"
            emphasis="quiet"
            onPress={confirmed(
              { title: `Remove ${pet.name}?`, message: 'Its files are deleted from your pets. You can add it again later.', confirm: 'Remove', destructive: true },
              { type: 'invoke', command: 'remove-pet', input: { pet: pet.id } },
            )}
          />
        )}
      </HStack>
    </Box>
  )
}

function Placement({ prefs, overlays }: { prefs: Prefs; overlays: boolean }) {
  return (
    <Section title="Above the app" footer="The size and whether it shows are yours, on each of your devices.">
      <Segmented label="Size" options={SIZES} value={prefs.size} onChange={{ type: 'invoke', command: 'resize' }} />
      <Switch
        label="Show the pet"
        help="It walks above the pages and reacts to what you play. You can move it by its name tag."
        value={prefs.shown}
        onChange={{ type: 'invoke', command: 'show' }}
      />
      {!overlays && (
        <Text style="caption" tone="muted">
          Here your pet is on this page. It walks above the pages, and sits in the player, in the web and desktop apps.
        </Text>
      )}
    </Section>
  )
}

function AddPet({ folder }: { folder: string }) {
  return (
    <Section title="A pet of your own">
      <ProseText
        blocks={[
          'A pet in the **Codex pet format**: its `spritesheet.webp`, a WebP of 1536 x 1872 pixels (8 columns by 9 rows of 192 x 208), with its `pet.json` beside it if you have one.',
          'Choose both files at once. Without a `pet.json`, Songstress asks for the pet’s name.',
        ]}
      />
      <Button
        title="Add a pet"
        icon="add"
        onPress={{ type: 'upload', title: 'Add a pet', accept: ['image', 'json'], folder: `pets/${folder}`, many: true, command: 'add-pet', input: { pet: folder } }}
      />
    </Section>
  )
}

songstress.ui.pages.register('pets', async (context) => {
  const { prefs, own } = await loadChoice(context.userId)
  const chosen = chosenPet(prefs, own)
  return (
    <Stack gap="large">
      <Section title="Your pet" footer="It runs while a song plays, waves at each new one, jumps when you like one and rests when you pause.">
        <Grid columns={3}>
          {allPets(own).map((pet) => (
            <PetCard key={pet.id} pet={pet} chosen={pet.id === chosen.id} />
          ))}
        </Grid>
      </Section>
      <Placement prefs={prefs} overlays={context.client.capabilities.overlays !== false} />
      <AddPet folder={newFolder()} />
    </Stack>
  )
})
