import { describe, expect, it } from 'vite-plus/test';
import { effectivePermissions, togglePermission } from '@/lib/permissions';
import type { PermissionOption } from '@/types';

const option = (value: string, requires: string | null = null): PermissionOption => ({
    value,
    label: value,
    description: null,
    requires,
});
const options = [option('view'), option('manage', 'view'), option('report')];

describe('hak akses', () => {
    it('hak akses khusus orang menang atas grup', () => {
        expect(effectivePermissions(options, ['view'], { report: true })).toEqual(['view', 'report']);
        expect(effectivePermissions(options, ['view', 'report'], { report: false })).toEqual(['view']);
    });

    it('hak akses tanpa syaratnya tidak berlaku', () => {
        expect(effectivePermissions(options, ['view', 'manage'], { view: false })).toEqual([]);
        expect(effectivePermissions(options, [], { manage: true })).toEqual([]);
    });

    it('mencentang ikut mencentang syaratnya, menghapus ikut menghapus yang bergantung', () => {
        expect(togglePermission(options, [], 'manage', true)).toEqual(['view', 'manage']);
        expect(togglePermission(options, ['view', 'manage', 'report'], 'view', false)).toEqual(['report']);
    });
});
