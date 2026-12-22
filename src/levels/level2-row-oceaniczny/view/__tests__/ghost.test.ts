import { Container, Sprite, Texture } from 'pixi.js';
import { describe, expect, it } from 'vitest';
import { Ghost } from '../ghost';

describe('ghost of the unlit things (plan 12 A)', () => {
  it('follows where its source is, how it stands and whether it shows', () => {
    const source = new Container();
    const group = source.addChild(new Container());
    const sprite = group.addChild(new Sprite(Texture.WHITE));
    const ghost = new Ghost(source, 0.4);

    group.position.set(10, 20);
    sprite.anchor.set(0.5);
    sprite.rotation = 1;
    sprite.tint = 0xff0000;
    ghost.sync();
    const g = ghost.container.children[0] as Container;
    const s = g.children[0] as Sprite;
    expect(ghost.container.alpha).toBeCloseTo(0.4);
    expect([g.x, g.y, s.rotation, s.anchor.x, s.tint]).toEqual([10, 20, 1, 0.5, 0xff0000]);
    expect(s.texture).toBe(Texture.WHITE);

    group.visible = false;
    ghost.sync();
    expect(g.visible).toBe(false);
  });

  it('never doubles its own children', () => {
    const source = new Container();
    source.addChild(new Sprite(Texture.WHITE));
    const ghost = new Ghost(source);
    ghost.sync();
    ghost.sync();
    expect(ghost.container.children).toHaveLength(1);
  });
});
