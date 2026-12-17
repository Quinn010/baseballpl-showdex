import {
  BootdexClassicAdapter,
  BootdexManager,
  BootdexPreactAdapter,
  CalcdexClassicBootstrapper,
  CalcdexPreactBootstrapper,
  DevdexClassicBootstrapper,
  DevdexPreactBootstrapper,
  HellodexClassicBootstrapper,
  HellodexPreactBootstrapper,
  HonkdexClassicBootstrapper,
  HonkdexPreactBootstrapper,
  NotedexClassicBootstrapper,
  NotedexPreactBootstrapper,
  TeamdexClassicBootstrapper,
  TeamdexPreactBootstrapper,
} from '@showdex/pages';
import { logger, wtf } from '@showdex/utils/debug';
// note: deep import (NOT the debug barrel) on purpose — wiring lives outside the logger->teledex path
import { wireTeledexSink } from '@showdex/utils/debug/teledex/teledexSink';
import '@showdex/styles/global.scss';

const l = logger('@showdex/bootstrap');

export const startShowdex = async (): Promise<void> => {
  // inject the teledex IndexedDB/flush backend once, up-front
  wireTeledexSink();

  switch (window.__SHOWDEX_HOST) {
    case 'preact': {
      l.silly(
        'welcome to Showdex for pre\'s react edition !!!',
        '\n', 'PS', '(typeof)', wtf(window.PS), '(start)', window.PS.startTime,
        '\n', '__SHOWDEX_HOST', window.__SHOWDEX_HOST,
        '\n', '__SHOWDEX_INIT', window.__SHOWDEX_INIT,
        '\n', '(note: no relation to @pre ... that was for the punies hehe)',
      );

      BootdexManager.register('calcdex', CalcdexPreactBootstrapper);
      BootdexManager.register('devdex', DevdexPreactBootstrapper);
      BootdexManager.register('hellodex', HellodexPreactBootstrapper);
      BootdexManager.register('honkdex', HonkdexPreactBootstrapper);
      BootdexManager.register('notedex', NotedexPreactBootstrapper);

      await BootdexPreactAdapter.run();
      new CalcdexPreactBootstrapper().run();
      new TeamdexPreactBootstrapper().run();
      new HellodexPreactBootstrapper().run();
      new HonkdexPreactBootstrapper().run();
      new NotedexPreactBootstrapper().run();
      new DevdexPreactBootstrapper().run();

      break;
    }

    case 'classic': {
      BootdexManager.register('calcdex', CalcdexClassicBootstrapper);
      BootdexManager.register('devdex', DevdexClassicBootstrapper);
      BootdexManager.register('hellodex', HellodexClassicBootstrapper);
      BootdexManager.register('honkdex', HonkdexClassicBootstrapper);
      BootdexManager.register('notedex', NotedexClassicBootstrapper);
      BootdexClassicAdapter.receiverFactory = (roomId) => () => void new CalcdexClassicBootstrapper(roomId).run();

      await BootdexClassicAdapter.run();
      new TeamdexClassicBootstrapper().run();
      new HellodexClassicBootstrapper().run();
      new HonkdexClassicBootstrapper().run();
      new NotedexClassicBootstrapper().run();
      new DevdexClassicBootstrapper().run();

      break;
    }

    default: {
      l.error(
        'Couldn\'t determine what __SHOWDEX_HOST we\'re in rn o_O',
        '\n', '__SHOWDEX_HOST', window.__SHOWDEX_HOST,
        '\n', '__SHOWDEX_INIT', window.__SHOWDEX_INIT,
      );

      throw new Error('Showdex attempted to run in an unsupported Showdown host.');
    }
  }

  l.success(window.__SHOWDEX_INIT, 'for', window.__SHOWDEX_HOST, 'initialized!');
};
