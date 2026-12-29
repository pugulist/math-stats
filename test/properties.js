'use strict';

const assert = require('node:assert/strict');
const fc = require('fast-check');
const stats = require('../index');

// Keep sums exact and include ties, negative values and singletons.
const number = fc.integer({ min: -10000, max: 10000 });
const sample = fc.array(number, { minLength: 1, maxLength: 64 });

describe('statistical properties', function() {
    it('keeps the median between the extrema', function() {
        fc.assert(fc.property(sample, xs => {
            const middle = stats.median(xs);
            assert.ok(stats.min(xs) <= middle && middle <= stats.max(xs));
        }));
    });

    it('matches the median at the 50th percentile', function() {
        fc.assert(fc.property(sample, xs => {
            assert.equal(stats.percentile(xs, 50), stats.median(xs));
        }));
    });

    it('matches the extrema at the endpoints of the percentile scale', function() {
        fc.assert(fc.property(sample, xs => {
            assert.equal(stats.percentile(xs, 0), Math.min(...xs));
            assert.equal(stats.percentile(xs, 100), Math.max(...xs));
        }));
    });

    it('shifts the mean by the same amount as the data', function() {
        fc.assert(fc.property(sample, number, (xs, offset) => {
            const shifted = xs.map(x => x + offset);
            assert.ok(Math.abs(stats.mean(shifted) - (stats.mean(xs) + offset)) < 1e-10);
        }));
    });

    it('never gives negative population variance', function() {
        fc.assert(fc.property(sample, xs => {
            assert.ok(stats.variance(xs) >= 0);
        }));
    });

    it('agrees with the ordinary mean for equal positive weights', function() {
        fc.assert(fc.property(sample, fc.integer({ min: 1, max: 100 }), (xs, weight) => {
            assert.equal(stats.weightedMean(xs, xs.map(() => weight)), stats.mean(xs));
        }));
    });

    it('does not modify the data or weights', function() {
        const positive = fc.array(fc.integer({ min: 1, max: 100 }), { minLength: 2, maxLength: 64 });
        fc.assert(fc.property(positive, xs => {
            const values = Object.freeze(xs.slice());
            const weights = Object.freeze(xs.map(() => 1));
            for (const fn of [
                stats.mean, stats.median, stats.mode, stats.variance, stats.standardDeviation,
                stats.sampleVariance, stats.sampleStandardDeviation, stats.min, stats.max,
                stats.range, stats.geometricMean, stats.harmonicMean
            ]) {
                fn(values);
            }
            stats.percentile(values, 25);
            stats.weightedMean(values, weights);
            assert.deepEqual(values, xs);
            assert.ok(weights.every(w => w === 1));
        }));
    });
});
