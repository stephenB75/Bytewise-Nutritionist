/**
 * Room for two columns: tablets, an open foldable, and any phone turned sideways.
 * An upright foldable (669 wide) stays at one column, also while its keyboard makes the page shorter.
 * Tailwind's `wide:` uses the same rule.
 */
export const WIDE_SCREEN = '(min-width: 740px), (min-width: 660px) and (max-height: 430px)';
