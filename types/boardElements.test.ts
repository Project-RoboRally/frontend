/**
 * @author August
 */

import { describe, expect, it } from 'vitest';

import { getElementImage } from './boardElements';

describe('getElementImage', () => {
  it('draws each gear with the way it turns', () => {
    expect(getElementImage([{ type: 'GEAR', rotationDirection: 'CLOCKWISE' }])).toBe(
      '/boardElements/gear_clockwise.png',
    );
    expect(getElementImage([{ type: 'GEAR', rotationDirection: 'COUNTERCLOCKWISE' }])).toBe(
      '/boardElements/gear_counterclockwise.png',
    );
  });
});
