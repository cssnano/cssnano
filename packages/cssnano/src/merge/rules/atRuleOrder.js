/** @import {BlockRecord, NodeEntry} from '../../ir/blockRecord.js' */

/**
 * The latest position of each kind of transparent at-rule among the children
 * of one parent, with positions as `LastWriteIndex` takes them. Order matters
 * within a kind: the last definition of a name wins, and layers are ordered by
 * first appearance.
 */
export default class AtRuleOrder {
  /** @type {Map<string, number>} the latest position of each kind */
  #byKind = new Map();
  #last = -1;

  /**
   * @param {BlockRecord | NodeEntry} entry a transparent at-rule
   * @param {number} position
   */
  record(entry, position) {
    const kind = entry.orderKey;
    const previous = this.#byKind.get(kind) ?? -1;
    this.#byKind.set(kind, Math.max(previous, position));
    this.#last = Math.max(this.#last, position);
  }

  /**
   * Whether moving the transparent at-rule `entry` to `position` would carry it
   * past another of its kind.
   *
   * @param {BlockRecord | NodeEntry} entry a transparent at-rule
   * @param {number} position
   * @return {boolean}
   */
  reorders(entry, position) {
    // Most stylesheets have no at-rule after `position`, so skip the lookup.
    return (
      this.#last > position &&
      (this.#byKind.get(entry.orderKey) ?? -1) > position
    );
  }
}
