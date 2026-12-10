// #region example
import { parseProse, proseSpans, proseToMarkdown } from 'songstress/prose'
import type { ProseBlock } from 'songstress/prose'
import { ProseText, Stack, Text } from 'songstress/ui'

// A page's text is a list of blocks, one line each: a paragraph,
// a heading ("## " or "### "), or an item of a list ("- ").
export const blocksOf = (text: string) => text.split('\n')
  .map((line) => line.trim()).filter((line) => line !== '').slice(0, 16)

const nameOf = (block: ProseBlock) => block.kind === 'list'
  ? `a list of ${block.items.length}` : `a ${block.kind}`

export function Example({ text }: { text: string }) {
  const blocks = blocksOf(text)
  const runs = proseSpans(blocks.at(-1) ?? '').map((span) => span.kind)
  return (
    <Stack gap="small">
      <ProseText blocks={blocks} />
      <Text style="caption" tone="muted">
        {`Read as ${parseProse(blocks).map(nameOf).join(', ')}.`
          + ` Its last line runs as ${runs.join(', ')}.`}
      </Text>
      <Text style="code">{proseToMarkdown(blocks)}</Text>
    </Stack>
  )
}
// #endregion
