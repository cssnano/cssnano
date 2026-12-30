import { test } from 'node:test';
import {
  discardOverriddenPlugins,
  processCSSFactory,
} from '../../../../util/testHelpers.js';

const { passthroughCSS, processCSS } = processCSSFactory(
  discardOverriddenPlugins()
);

test(
  'overridden @keyframes should be discarded correctly',
  processCSS(
    `@-webkit-keyframes fade-in {
  0% {
    opacity: 0;
  }
  100% {
    opacity: 0.8;
  }
}
@-WEBKIT-KEYFRAMES fade-in {
    0% {
        opacity: 0;
    }
    100% {
        opacity: 0.8;
    }
}
@keyframes fade-in {
  0% {
    opacity: 0;
  }
  100% {
    opacity: 0.8;
  }
}
@KEYFRAMES fade-in {
    0% {
        opacity: 0;
    }
    100% {
        opacity: 0.8;
    }
}
@media (max-width: 500px) {
  @-webkit-keyframes fade-in {
    0% {
      opacity: 0;
    }
    100% {
      opacity: 1;
    }
  }
  @keyframes fade-in {
    0% {
      opacity: 0;
    }
    100% {
      opacity: 1;
    }
  }
  @-webkit-keyframes fade-in {
    0% {
      opacity: 0;
    }
    100% {
      opacity: 0.8;
    }
  }
  @keyframes fade-in {
    0% {
      opacity: 0;
    }
    100% {
      opacity: 0.8;
    }
  }
  @supports (display: flex) {
    @-webkit-keyframes fade-in {
      0% {
        opacity: 0;
      }
      100% {
        opacity: 1;
      }
    }
    @keyframes fade-in {
      0% {
        opacity: 0;
      }
      100% {
        opacity: 1;
      }
    }
  }
}
@-webkit-keyframes fade-in {
  0% {
    opacity: 0;
  }
  100% {
    opacity: 1;
  }
}
@keyframes fade-in {
  0% {
    opacity: 0;
  }
  100% {
    opacity: 1;
  }
}
`,
    `@media (max-width: 500px) {
  @-webkit-keyframes fade-in {
    0% {
      opacity: 0;
    }
    100% {
      opacity: 0.8;
    }
  }
  @keyframes fade-in {
    0% {
      opacity: 0;
    }
    100% {
      opacity: 0.8;
    }
  }
  @supports (display: flex) {
    @-webkit-keyframes fade-in {
      0% {
        opacity: 0;
      }
      100% {
        opacity: 1;
      }
    }
    @keyframes fade-in {
      0% {
        opacity: 0;
      }
      100% {
        opacity: 1;
      }
    }
  }
}
@-webkit-keyframes fade-in {
  0% {
    opacity: 0;
  }
  100% {
    opacity: 1;
  }
}
@keyframes fade-in {
  0% {
    opacity: 0;
  }
  100% {
    opacity: 1;
  }
}
`
  )
);

test(
  'should support keyframes inside CSS style rules',
  processCSS(
    `.card {
  @keyframes pulse {
    0% { opacity: 0; }
  }
  @keyframes pulse {
    0% { opacity: 1; }
  }
}`,
    `.card {
  @keyframes pulse {
    0% { opacity: 1; }
  }
}`
  )
);

// Browsers ignore an at-rule that a style rule cannot hold, so the one inside
// the style rule overrides nothing.
test(
  'should keep root keyframes before keyframes of the same name inside a style rule',
  passthroughCSS('@keyframes a{0%{top:0}}.b{@keyframes a{0%{top:1px}}}')
);

test(
  'should keep root keyframes before keyframes of the same name inside an unknown at-rule, which may not apply',
  passthroughCSS(
    '@keyframes a{0%{top:0}}@when media(print){@keyframes a{0%{top:1px}}}'
  )
);

test(
  'should keep keyframes before a @keyframes statement, which is invalid',
  passthroughCSS('@keyframes a{0%{top:0}}@keyframes a;')
);

test(
  'should discard multiple preceding duplicates leaving only the trailing definition',
  processCSS(
    `@keyframes fade {
  0% { opacity: 0; }
}
@keyframes fade {
  0% { opacity: 0.5; }
}
@keyframes fade {
  0% { opacity: 1; }
}`,
    `@keyframes fade {
  0% { opacity: 1; }
}`
  )
);
