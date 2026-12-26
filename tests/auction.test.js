import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialState } from '../src/engine/state.js';
import { AuctionEngine } from '../src/engine/auction.js';

test('Auction pass lets player lose lot without breaking sandbox vehicles', () => {
  const s = createInitialState();
  const engine = new AuctionEngine(s);
  const res = engine.passLot();
  assert.equal(res.status, 'lost');
  assert.equal(s.unlockedVehicles.includes('lion_hypercar'), true);
  assert.equal(s.unlockedVehicles.includes('diamond_crown_hyper'), false);
});

test('Auction Arban Tarban wins immediately and unlocks collector vehicle', () => {
  const s = createInitialState();
  const engine = new AuctionEngine(s);
  const res = engine.arbanTarbanAllIn();
  assert.equal(res.status, 'won');
  assert.equal(res.highBidder, 'Sheru Bhai');
  assert.equal(s.unlockedVehicles.includes('diamond_crown_hyper'), true);
  assert.equal(s.wonAuctionLots.includes('lot_crown_hyper'), true);
});

test('Auction nextLot cycles cleanly and negative raise is sanitized', () => {
  const s = createInitialState();
  const engine = new AuctionEngine(s);
  const before = engine.currentBid;
  engine.raiseBid(-50);
  assert.ok(engine.currentBid > before);
  const lot2 = engine.nextLot();
  assert.equal(lot2.lot.id, 'lot_gold_f1');
  assert.equal(lot2.status, 'bidding');
});
