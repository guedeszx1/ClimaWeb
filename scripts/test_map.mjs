import test from 'node:test'
import assert from 'node:assert/strict'
import {
  getDomainLabel,
  getDomainShortLabel,
  resolveRegionKeyFromProps,
  pointInGeometry,
  findFeatureAtPoint
} from '../src/domain/climaticDomains.js'
import {
  DEFAULT_PHI0,
  createEquirectangularProjection,
  computeFullscreenMapSize,
  clusterStations
} from '../src/components/map/projection.js'
import {
  MIN_ZOOM,
  MAX_ZOOM,
  clampZoom,
  clampPan,
  zoomAtPoint
} from '../src/components/map/useMapZoom.js'

test('Mendonca domain labels and fallback region_key resolution', () => {
  assert.equal(getDomainLabel('Centro'), '4 Clima tropical do Brasil Central (úmido-seco)')
  assert.equal(getDomainShortLabel('Sul'), '5 Subtropical úmido')
  assert.equal(resolveRegionKeyFromProps({ macrotipo_id: 3 }), 'Litoral')
  assert.equal(resolveRegionKeyFromProps({ region_key: 'Norte' }), 'Norte')
  assert.equal(resolveRegionKeyFromProps({ Regiao: 'Região Central' }), 'Centro')
})

test('pointInGeometry and findFeatureAtPoint detect inside vs outside polygons', () => {
  const geo = {
    features: [
      {
        properties: { subtipo: '4a', macrotipo_id: 4 },
        geometry: {
          type: 'Polygon',
          coordinates: [[[-50, -20], [-45, -20], [-45, -15], [-50, -15], [-50, -20]]]
        }
      }
    ]
  }
  assert.equal(pointInGeometry(-48, -17, geo.features[0].geometry), true)
  assert.equal(pointInGeometry(-40, -17, geo.features[0].geometry), false)
  assert.equal(findFeatureAtPoint(-48, -17, geo)?.properties.subtipo, '4a')
  assert.equal(findFeatureAtPoint(-40, -17, geo), null)
})

test('createEquirectangularProjection applies cos(phi0) with phi0=-14 and roundtrips', () => {
  const geo = {
    features: [
      {
        geometry: {
          type: 'Polygon',
          coordinates: [[[-74, -34], [-34, -34], [-34, 5], [-74, 5], [-74, -34]]]
        }
      }
    ]
  }
  const proj = createEquirectangularProjection(geo, { width: 600 })
  assert.equal(proj.phi0, DEFAULT_PHI0)
  assert.ok(Math.abs(proj.cosPhi0 - Math.cos((-14 * Math.PI) / 180)) < 1e-12)
  assert.ok(proj.dx < 40) // 40 * cos(-14 deg) < 40
  const pt = proj.project(-47.9, -15.8)
  const back = proj.unproject(pt.x, pt.y)
  assert.ok(Math.abs(back.lng - (-47.9)) < 1e-9)
  assert.ok(Math.abs(back.lat - (-15.8)) < 1e-9)
})

test('computeFullscreenMapSize follows S=min(Wvp-2g,(Hvp-hBar-2g)*dx/dy)', () => {
  const desktop = computeFullscreenMapSize(1440, 900, 110, 1.0, 16)
  assert.equal(desktop.width, 758)
  assert.equal(desktop.height, 758)
  const mobile = computeFullscreenMapSize(390, 844, 110, 1.0, 16)
  assert.equal(mobile.width, 358)
  assert.equal(mobile.height, 358)
})

test('zoomAtPoint anchors cursor t2=p-(p-t)*(k2/k) and clamps pan and zoom [1,16]', () => {
  assert.equal(clampZoom(0.2), MIN_ZOOM)
  assert.equal(clampZoom(32), MAX_ZOOM)

  const state0 = { k: 1, tx: 0, ty: 0 }
  const zoomed = zoomAtPoint(state0, 4, 250, 200, 600, 600)
  assert.equal(zoomed.k, 4)
  assert.equal(zoomed.tx, 250 - 250 * 4)
  assert.equal(zoomed.ty, 200 - 200 * 4)

  const clamped = clampPan(50, -9999, 2, 600, 600)
  assert.equal(clamped.tx, 0)
  assert.equal(clamped.ty, -600)
})

test('clusterStations groups nearby stations for k<3 and keeps selected/compare unclustered', () => {
  const stations = [
    { cod: 'A001', x: 100, y: 100 },
    { cod: 'A002', x: 105, y: 104 },
    { cod: 'A003', x: 108, y: 102 },
    { cod: 'A004', x: 300, y: 300 }
  ]
  const lowZoom = clusterStations(stations, { k: 1, cellPx: 28, selectedCod: 'A001', compareCod: 'A004' })
  assert.equal(lowZoom.clusters.length, 1)
  assert.equal(lowZoom.clusters[0].count, 2) // A002 + A003
  assert.deepEqual(lowZoom.singles.map((s) => s.cod).sort(), ['A001', 'A004'])

  const highZoom = clusterStations(stations, { k: 3, cellPx: 28, selectedCod: 'A001', compareCod: 'A004' })
  assert.equal(highZoom.clusters.length, 0)
  assert.equal(highZoom.singles.length, 4)
})
