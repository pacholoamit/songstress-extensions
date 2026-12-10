// Written by "pnpm manifest:playground" from each lesson's folder. Never edit it by hand.

import type { Lesson } from '../kit/types'
import { lesson as welcomeLesson } from './welcome/lesson'
import { Practice as welcomePractice } from './welcome/practice'
import { lesson as createLesson } from './create/lesson'
import { Practice as createPractice } from './create/practice'
import { lesson as manifestLesson } from './manifest/lesson'
import { Practice as manifestPractice } from './manifest/practice'
import { lesson as entriesLesson } from './entries/lesson'
import { Practice as entriesPractice } from './entries/practice'
import { lesson as permissionsLesson } from './permissions/lesson'
import { Practice as permissionsPractice } from './permissions/practice'
import { lesson as sandboxLesson } from './sandbox/lesson'
import { Practice as sandboxPractice } from './sandbox/practice'
import { lesson as errorsLesson } from './errors/lesson'
import { Practice as errorsPractice } from './errors/practice'
import { lesson as debuggingLesson } from './debugging/lesson'
import { Practice as debuggingPractice } from './debugging/practice'
import debuggingCode2 from './debugging/piece.json'
import { lesson as jsxLesson } from './jsx/lesson'
import { Practice as jsxPractice } from './jsx/practice'
import { lesson as stacksLesson } from './stacks/lesson'
import { Practice as stacksPractice } from './stacks/practice'
import { lesson as boxesLesson } from './boxes/lesson'
import { Practice as boxesPractice } from './boxes/practice'
import { lesson as tabsLesson } from './tabs/lesson'
import { Practice as tabsPractice } from './tabs/practice'
import { lesson as textLesson } from './text/lesson'
import { Practice as textPractice } from './text/practice'
import { lesson as glyphsLesson } from './glyphs/lesson'
import { Practice as glyphsPractice } from './glyphs/practice'
import { lesson as imagesLesson } from './images/lesson'
import { Practice as imagesPractice } from './images/practice'
import imagesCode1 from './images/piece.json'
import { lesson as spritesLesson } from './sprites/lesson'
import { Practice as spritesPractice } from './sprites/practice'
import { lesson as feedbackLesson } from './feedback/lesson'
import { Practice as feedbackPractice } from './feedback/practice'
import { lesson as buttonsLesson } from './buttons/lesson'
import { Practice as buttonsPractice } from './buttons/practice'
import { lesson as togglesLesson } from './toggles/lesson'
import { Practice as togglesPractice } from './toggles/practice'
import { lesson as sliderLesson } from './slider/lesson'
import { Practice as sliderPractice } from './slider/practice'
import { lesson as choicesLesson } from './choices/lesson'
import { Practice as choicesPractice } from './choices/practice'
import { lesson as textInputLesson } from './text-input/lesson'
import { Practice as textInputPractice } from './text-input/practice'
import { lesson as datesLesson } from './dates/lesson'
import { Practice as datesPractice } from './dates/practice'
import { lesson as handlersLesson } from './handlers/lesson'
import { Practice as handlersPractice } from './handlers/practice'
import handlersCode2 from './handlers/piece.json'
import { lesson as formsLesson } from './forms/lesson'
import { Practice as formsPractice } from './forms/practice'
import formsCode2 from './forms/piece.json'
import { lesson as listsLesson } from './lists/lesson'
import { Practice as listsPractice } from './lists/practice'
import { lesson as tablesLesson } from './tables/lesson'
import { Practice as tablesPractice } from './tables/practice'
import { lesson as treesLesson } from './trees/lesson'
import { Practice as treesPractice } from './trees/practice'
import { lesson as shelvesLesson } from './shelves/lesson'
import { Practice as shelvesPractice } from './shelves/practice'
import { lesson as libraryItemsLesson } from './library-items/lesson'
import { Practice as libraryItemsPractice } from './library-items/practice'
import libraryItemsCode1 from './library-items/piece.json'
import { lesson as useStateLesson } from './use-state/lesson'
import { Practice as useStatePractice } from './use-state/practice'
import { lesson as effectsLesson } from './effects/lesson'
import { Practice as effectsPractice } from './effects/practice'
import { lesson as asyncLesson } from './async/lesson'
import { Practice as asyncPractice } from './async/practice'
import { lesson as storesLesson } from './stores/lesson'
import { Practice as storesPractice } from './stores/practice'
import { lesson as storedLesson } from './stored/lesson'
import { Practice as storedPractice } from './stored/practice'
import storedCode2 from './stored/piece.json'
import { lesson as storageLesson } from './storage/lesson'
import { Practice as storagePractice } from './storage/practice'
import storageCode3 from './storage/piece.json'
import { lesson as serverOnceLesson } from './server-once/lesson'
import { Practice as serverOncePractice } from './server-once/practice'
import serverOnceCode2 from './server-once/piece.json'
import { lesson as pagesLesson } from './pages/lesson'
import { Practice as pagesPractice } from './pages/practice'
import pagesCode2 from './pages/piece.json'
import { lesson as screensLesson } from './screens/lesson'
import { Practice as screensPractice } from './screens/practice'
import { lesson as panelsLesson } from './panels/lesson'
import { Practice as panelsPractice } from './panels/practice'
import panelsCode2 from './panels/piece.json'
import { lesson as statusLesson } from './status/lesson'
import { Practice as statusPractice } from './status/practice'
import statusCode2 from './status/piece.json'
import { lesson as sidebarLesson } from './sidebar/lesson'
import { Practice as sidebarPractice } from './sidebar/practice'
import { lesson as menusLesson } from './menus/lesson'
import { Practice as menusPractice } from './menus/practice'
import menusCode2 from './menus/piece.json'
import { lesson as contextLesson } from './context/lesson'
import { Practice as contextPractice } from './context/practice'
import contextCode3 from './context/piece.json'
import { lesson as noticesLesson } from './notices/lesson'
import { Practice as noticesPractice } from './notices/practice'
import noticesCode2 from './notices/piece.json'
import { lesson as askingLesson } from './asking/lesson'
import { Practice as askingPractice } from './asking/practice'
import askingCode2 from './asking/piece.json'
import { lesson as overlaysLesson } from './overlays/lesson'
import { Practice as overlaysPractice } from './overlays/practice'
import overlaysCode3 from './overlays/piece.json'
import { lesson as canvasLesson } from './canvas/lesson'
import { Practice as canvasPractice } from './canvas/practice'
import { lesson as viewsLesson } from './views/lesson'
import { Practice as viewsPractice } from './views/practice'
import viewsCode5 from './views/piece.json'
import { lesson as liveLesson } from './live/lesson'
import { Practice as livePractice } from './live/practice'
import liveCode2 from './live/piece.json'
import { lesson as commandsLesson } from './commands/lesson'
import { Practice as commandsPractice } from './commands/practice'
import commandsCode2 from './commands/piece.json'
import { lesson as serverHooksLesson } from './server-hooks/lesson'
import { Practice as serverHooksPractice } from './server-hooks/practice'
import serverHooksCode2 from './server-hooks/piece.json'
import { lesson as lifecycleLesson } from './lifecycle/lesson'
import { Practice as lifecyclePractice } from './lifecycle/practice'
import lifecycleCode2 from './lifecycle/piece.json'
import { lesson as jobsLesson } from './jobs/lesson'
import { Practice as jobsPractice } from './jobs/practice'
import jobsCode2 from './jobs/piece.json'
import { lesson as routesLesson } from './routes/lesson'
import { Practice as routesPractice } from './routes/practice'
import routesCode2 from './routes/piece.json'
import { lesson as networkLesson } from './network/lesson'
import { Practice as networkPractice } from './network/practice'
import networkCode2 from './network/piece.json'
import { lesson as helpersLesson } from './helpers/lesson'
import { Practice as helpersPractice } from './helpers/practice'
import helpersCode2 from './helpers/piece.json'
import { lesson as libraryLesson } from './library/lesson'
import { Practice as libraryPractice } from './library/practice'
import libraryCode2 from './library/piece.json'
import { lesson as listeningLesson } from './listening/lesson'
import { Practice as listeningPractice } from './listening/practice'
import listeningCode1 from './listening/piece.json'
import { lesson as lyricsLesson } from './lyrics/lesson'
import { Practice as lyricsPractice } from './lyrics/practice'
import lyricsCode1 from './lyrics/piece.json'
import { lesson as libraryWriteLesson } from './library-write/lesson'
import { Practice as libraryWritePractice } from './library-write/practice'
import libraryWriteCode3 from './library-write/piece.json'
import { lesson as acquireLesson } from './acquire/lesson'
import { Practice as acquirePractice } from './acquire/practice'
import { lesson as filesLesson } from './files/lesson'
import { Practice as filesPractice } from './files/practice'
import filesCode2 from './files/piece.json'
import { lesson as playerReadLesson } from './player-read/lesson'
import { Practice as playerReadPractice } from './player-read/practice'
import playerReadCode1 from './player-read/piece.json'
import { lesson as playerAskLesson } from './player-ask/lesson'
import { Practice as playerAskPractice } from './player-ask/practice'
import playerAskCode1 from './player-ask/piece.json'
import { lesson as queueLesson } from './queue/lesson'
import { Practice as queuePractice } from './queue/practice'
import queueCode1 from './queue/piece.json'
import { lesson as appEventsLesson } from './app-events/lesson'
import { Practice as appEventsPractice } from './app-events/practice'
import appEventsCode2 from './app-events/piece.json'
import { lesson as usersLesson } from './users/lesson'
import { Practice as usersPractice } from './users/practice'
import usersCode1 from './users/piece.json'
import { lesson as providersLesson } from './providers/lesson'
import { Practice as providersPractice } from './providers/practice'
import providersCode2 from './providers/piece.json'
import { lesson as providerSearchLesson } from './provider-search/lesson'
import { Practice as providerSearchPractice } from './provider-search/practice'
import providerSearchCode1 from './provider-search/piece.json'
import { lesson as providerLyricsLesson } from './provider-lyrics/lesson'
import { Practice as providerLyricsPractice } from './provider-lyrics/practice'
import providerLyricsCode1 from './provider-lyrics/piece.json'
import { lesson as providerMetadataLesson } from './provider-metadata/lesson'
import { Practice as providerMetadataPractice } from './provider-metadata/practice'
import providerMetadataCode1 from './provider-metadata/piece.json'
import { lesson as providerScrobbleLesson } from './provider-scrobble/lesson'
import { Practice as providerScrobblePractice } from './provider-scrobble/practice'
import providerScrobbleCode1 from './provider-scrobble/piece.json'
import { lesson as providerPlayLesson } from './provider-play/lesson'
import { Practice as providerPlayPractice } from './provider-play/practice'
import providerPlayCode1 from './provider-play/piece.json'
import { lesson as themesLesson } from './themes/lesson'
import { Practice as themesPractice } from './themes/practice'
import themesCode0 from './themes/playground.json'
import themesCode4 from './themes/piece.json'
import { lesson as coloursLesson } from './colours/lesson'
import { Practice as coloursPractice } from './colours/practice'
import { lesson as settingsLesson } from './settings/lesson'
import { Practice as settingsPractice } from './settings/practice'
import settingsCode2 from './settings/piece.json'
import { lesson as signInLesson } from './sign-in/lesson'
import { Practice as signInPractice } from './sign-in/practice'
import signInCode2 from './sign-in/piece.json'
import { lesson as secretsLesson } from './secrets/lesson'
import { Practice as secretsPractice } from './secrets/practice'
import secretsCode2 from './secrets/piece.json'
import { lesson as mockHostLesson } from './mock-host/lesson'
import { Practice as mockHostPractice } from './mock-host/practice'
import { lesson as mountLesson } from './mount/lesson'
import { Practice as mountPractice } from './mount/practice'
import { lesson as testServerLesson } from './test-server/lesson'
import { Practice as testServerPractice } from './test-server/practice'
import { lesson as checkLesson } from './check/lesson'
import { Practice as checkPractice } from './check/practice'
import { lesson as versionsLesson } from './versions/lesson'
import { Practice as versionsPractice } from './versions/practice'
import { lesson as devPackLesson } from './dev-pack/lesson'
import { Practice as devPackPractice } from './dev-pack/practice'
import { lesson as publishLesson } from './publish/lesson'
import { Practice as publishPractice } from './publish/practice'
import { lesson as agentsLesson } from './agents/lesson'
import { Practice as agentsPractice } from './agents/practice'

/** Every written lesson, in course order. */
export const LESSONS: readonly Lesson[] = [
  { ...welcomeLesson, Practice: welcomePractice, sources: { 'example.tsx': null } },
  { ...createLesson, Practice: createPractice, sources: { 'example.tsx': null } },
  { ...manifestLesson, Practice: manifestPractice, sources: { 'example.tsx': null } },
  { ...entriesLesson, Practice: entriesPractice, sources: { 'example.tsx': null } },
  { ...permissionsLesson, Practice: permissionsPractice, sources: { 'example.tsx': null } },
  { ...sandboxLesson, Practice: sandboxPractice, sources: { 'example.tsx': null, 'limits.tsx': null } },
  { ...errorsLesson, Practice: errorsPractice, sources: { 'example.tsx': null } },
  { ...debuggingLesson, Practice: debuggingPractice, sources: { 'example.tsx': null, 'server.ts': null, 'piece.json': `${JSON.stringify(debuggingCode2, null, 2)}\n` } },
  { ...jsxLesson, Practice: jsxPractice, sources: { 'example.tsx': null } },
  { ...stacksLesson, Practice: stacksPractice, sources: { 'example.tsx': null } },
  { ...boxesLesson, Practice: boxesPractice, sources: { 'example.tsx': null } },
  { ...tabsLesson, Practice: tabsPractice, sources: { 'example.tsx': null } },
  { ...textLesson, Practice: textPractice, sources: { 'example.tsx': null } },
  { ...glyphsLesson, Practice: glyphsPractice, sources: { 'example.tsx': null } },
  { ...imagesLesson, Practice: imagesPractice, sources: { 'example.tsx': null, 'piece.json': `${JSON.stringify(imagesCode1, null, 2)}\n` } },
  { ...spritesLesson, Practice: spritesPractice, sources: { 'example.tsx': null } },
  { ...feedbackLesson, Practice: feedbackPractice, sources: { 'example.tsx': null } },
  { ...buttonsLesson, Practice: buttonsPractice, sources: { 'example.tsx': null } },
  { ...togglesLesson, Practice: togglesPractice, sources: { 'example.tsx': null } },
  { ...sliderLesson, Practice: sliderPractice, sources: { 'example.tsx': null } },
  { ...choicesLesson, Practice: choicesPractice, sources: { 'example.tsx': null } },
  { ...textInputLesson, Practice: textInputPractice, sources: { 'example.tsx': null } },
  { ...datesLesson, Practice: datesPractice, sources: { 'example.tsx': null } },
  { ...handlersLesson, Practice: handlersPractice, sources: { 'example.tsx': null, 'server.ts': null, 'piece.json': `${JSON.stringify(handlersCode2, null, 2)}\n` } },
  { ...formsLesson, Practice: formsPractice, sources: { 'server.ts': null, 'example.tsx': null, 'piece.json': `${JSON.stringify(formsCode2, null, 2)}\n` } },
  { ...listsLesson, Practice: listsPractice, sources: { 'example.tsx': null, 'screen.ts': null } },
  { ...tablesLesson, Practice: tablesPractice, sources: { 'example.tsx': null } },
  { ...treesLesson, Practice: treesPractice, sources: { 'example.tsx': null, 'screen.ts': null } },
  { ...shelvesLesson, Practice: shelvesPractice, sources: { 'example.tsx': null, 'screen.ts': null } },
  { ...libraryItemsLesson, Practice: libraryItemsPractice, sources: { 'example.tsx': null, 'piece.json': `${JSON.stringify(libraryItemsCode1, null, 2)}\n` } },
  { ...useStateLesson, Practice: useStatePractice, sources: { 'example.tsx': null } },
  { ...effectsLesson, Practice: effectsPractice, sources: { 'example.tsx': null } },
  { ...asyncLesson, Practice: asyncPractice, sources: { 'example.tsx': null } },
  { ...storesLesson, Practice: storesPractice, sources: { 'example.tsx': null, 'store.ts': null } },
  { ...storedLesson, Practice: storedPractice, sources: { 'example.tsx': null, 'server.ts': null, 'piece.json': `${JSON.stringify(storedCode2, null, 2)}\n` } },
  { ...storageLesson, Practice: storagePractice, sources: { 'example.tsx': null, 'count.tsx': null, 'server.ts': null, 'piece.json': `${JSON.stringify(storageCode3, null, 2)}\n` } },
  { ...serverOnceLesson, Practice: serverOncePractice, sources: { 'server.tsx': null, 'example.tsx': null, 'piece.json': `${JSON.stringify(serverOnceCode2, null, 2)}\n` } },
  { ...pagesLesson, Practice: pagesPractice, sources: { 'example.tsx': null, 'server.ts': null, 'piece.json': `${JSON.stringify(pagesCode2, null, 2)}\n` } },
  { ...screensLesson, Practice: screensPractice, sources: { 'kinds.ts': null, 'example.tsx': null } },
  { ...panelsLesson, Practice: panelsPractice, sources: { 'server.ts': null, 'example.tsx': null, 'piece.json': `${JSON.stringify(panelsCode2, null, 2)}\n` } },
  { ...statusLesson, Practice: statusPractice, sources: { 'server.ts': null, 'example.tsx': null, 'piece.json': `${JSON.stringify(statusCode2, null, 2)}\n` } },
  { ...sidebarLesson, Practice: sidebarPractice, sources: { 'example.tsx': null } },
  { ...menusLesson, Practice: menusPractice, sources: { 'example.tsx': null, 'server.ts': null, 'piece.json': `${JSON.stringify(menusCode2, null, 2)}\n` } },
  { ...contextLesson, Practice: contextPractice, sources: { 'example.tsx': null, 'keys.ts': null, 'server.ts': null, 'piece.json': `${JSON.stringify(contextCode3, null, 2)}\n` } },
  { ...noticesLesson, Practice: noticesPractice, sources: { 'example.tsx': null, 'server.ts': null, 'piece.json': `${JSON.stringify(noticesCode2, null, 2)}\n` } },
  { ...askingLesson, Practice: askingPractice, sources: { 'example.tsx': null, 'server.ts': null, 'piece.json': `${JSON.stringify(askingCode2, null, 2)}\n` } },
  { ...overlaysLesson, Practice: overlaysPractice, sources: { 'server.ts': null, 'example.tsx': null, 'overlay.test.ts': null, 'piece.json': `${JSON.stringify(overlaysCode3, null, 2)}\n` } },
  { ...canvasLesson, Practice: canvasPractice, sources: { 'example.tsx': null, 'webgl.tsx': null } },
  { ...viewsLesson, Practice: viewsPractice, sources: { 'example.tsx': null, 'scope.ts': null, 'scope.html': null, 'scope.test.ts': null, 'weigh.ts': null, 'piece.json': `${JSON.stringify(viewsCode5, null, 2)}\n` } },
  { ...liveLesson, Practice: livePractice, sources: { 'example.tsx': null, 'server.ts': null, 'piece.json': `${JSON.stringify(liveCode2, null, 2)}\n` } },
  { ...commandsLesson, Practice: commandsPractice, sources: { 'example.tsx': null, 'server.ts': null, 'piece.json': `${JSON.stringify(commandsCode2, null, 2)}\n` } },
  { ...serverHooksLesson, Practice: serverHooksPractice, sources: { 'server.ts': null, 'example.tsx': null, 'piece.json': `${JSON.stringify(serverHooksCode2, null, 2)}\n` } },
  { ...lifecycleLesson, Practice: lifecyclePractice, sources: { 'server.ts': null, 'example.tsx': null, 'piece.json': `${JSON.stringify(lifecycleCode2, null, 2)}\n` } },
  { ...jobsLesson, Practice: jobsPractice, sources: { 'server.ts': null, 'example.tsx': null, 'piece.json': `${JSON.stringify(jobsCode2, null, 2)}\n` } },
  { ...routesLesson, Practice: routesPractice, sources: { 'server.ts': null, 'example.tsx': null, 'piece.json': `${JSON.stringify(routesCode2, null, 2)}\n` } },
  { ...networkLesson, Practice: networkPractice, sources: { 'server.ts': null, 'example.tsx': null, 'piece.json': `${JSON.stringify(networkCode2, null, 2)}\n` } },
  { ...helpersLesson, Practice: helpersPractice, sources: { 'server.ts': null, 'example.tsx': null, 'piece.json': `${JSON.stringify(helpersCode2, null, 2)}\n` } },
  { ...libraryLesson, Practice: libraryPractice, sources: { 'example.tsx': null, 'server.ts': null, 'piece.json': `${JSON.stringify(libraryCode2, null, 2)}\n` } },
  { ...listeningLesson, Practice: listeningPractice, sources: { 'example.tsx': null, 'piece.json': `${JSON.stringify(listeningCode1, null, 2)}\n` } },
  { ...lyricsLesson, Practice: lyricsPractice, sources: { 'example.tsx': null, 'piece.json': `${JSON.stringify(lyricsCode1, null, 2)}\n` } },
  { ...libraryWriteLesson, Practice: libraryWritePractice, sources: { 'server.ts': null, 'marks.ts': null, 'example.tsx': null, 'piece.json': `${JSON.stringify(libraryWriteCode3, null, 2)}\n` } },
  { ...acquireLesson, Practice: acquirePractice, sources: { 'find.ts': null, 'example.tsx': null } },
  { ...filesLesson, Practice: filesPractice, sources: { 'example.tsx': null, 'server.ts': null, 'piece.json': `${JSON.stringify(filesCode2, null, 2)}\n` } },
  { ...playerReadLesson, Practice: playerReadPractice, sources: { 'example.tsx': null, 'piece.json': `${JSON.stringify(playerReadCode1, null, 2)}\n` } },
  { ...playerAskLesson, Practice: playerAskPractice, sources: { 'example.tsx': null, 'piece.json': `${JSON.stringify(playerAskCode1, null, 2)}\n` } },
  { ...queueLesson, Practice: queuePractice, sources: { 'example.tsx': null, 'piece.json': `${JSON.stringify(queueCode1, null, 2)}\n` } },
  { ...appEventsLesson, Practice: appEventsPractice, sources: { 'client.ts': null, 'example.tsx': null, 'piece.json': `${JSON.stringify(appEventsCode2, null, 2)}\n` } },
  { ...usersLesson, Practice: usersPractice, sources: { 'server.ts': null, 'piece.json': `${JSON.stringify(usersCode1, null, 2)}\n` } },
  { ...providersLesson, Practice: providersPractice, sources: { 'example.tsx': null, 'source.ts': null, 'piece.json': `${JSON.stringify(providersCode2, null, 2)}\n` } },
  { ...providerSearchLesson, Practice: providerSearchPractice, sources: { 'server.ts': null, 'piece.json': `${JSON.stringify(providerSearchCode1, null, 2)}\n` } },
  { ...providerLyricsLesson, Practice: providerLyricsPractice, sources: { 'server.ts': null, 'piece.json': `${JSON.stringify(providerLyricsCode1, null, 2)}\n` } },
  { ...providerMetadataLesson, Practice: providerMetadataPractice, sources: { 'server.ts': null, 'piece.json': `${JSON.stringify(providerMetadataCode1, null, 2)}\n` } },
  { ...providerScrobbleLesson, Practice: providerScrobblePractice, sources: { 'server.ts': null, 'piece.json': `${JSON.stringify(providerScrobbleCode1, null, 2)}\n` } },
  { ...providerPlayLesson, Practice: providerPlayPractice, sources: { 'server.ts': null, 'piece.json': `${JSON.stringify(providerPlayCode1, null, 2)}\n` } },
  { ...themesLesson, Practice: themesPractice, sources: { 'playground.json': `${JSON.stringify(themesCode0, null, 2)}\n`, 'client.ts': null, 'example.tsx': null, 'file.tsx': null, 'piece.json': `${JSON.stringify(themesCode4, null, 2)}\n` } },
  { ...coloursLesson, Practice: coloursPractice, sources: { 'example.tsx': null } },
  { ...settingsLesson, Practice: settingsPractice, sources: { 'example.tsx': null, 'server.ts': null, 'piece.json': `${JSON.stringify(settingsCode2, null, 2)}\n` } },
  { ...signInLesson, Practice: signInPractice, sources: { 'server.ts': null, 'example.tsx': null, 'piece.json': `${JSON.stringify(signInCode2, null, 2)}\n` } },
  { ...secretsLesson, Practice: secretsPractice, sources: { 'server.ts': null, 'example.tsx': null, 'piece.json': `${JSON.stringify(secretsCode2, null, 2)}\n` } },
  { ...mockHostLesson, Practice: mockHostPractice, sources: { 'greet.test.ts': null, 'server.ts': null, 'example.tsx': null } },
  { ...mountLesson, Practice: mountPractice, sources: { 'counter.test.tsx': null, 'counter.tsx': null } },
  { ...testServerLesson, Practice: testServerPractice, sources: { 'server.test.ts': null } },
  { ...checkLesson, Practice: checkPractice, sources: { 'example.tsx': null } },
  { ...versionsLesson, Practice: versionsPractice, sources: { 'example.tsx': null } },
  { ...devPackLesson, Practice: devPackPractice, sources: { 'example.tsx': null } },
  { ...publishLesson, Practice: publishPractice, sources: { 'example.tsx': null } },
  { ...agentsLesson, Practice: agentsPractice, sources: { 'example.tsx': null } },
]
