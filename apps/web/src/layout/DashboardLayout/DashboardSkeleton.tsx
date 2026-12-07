import Icon from '@/components/Icon/Icon';
import { LogoMark } from '@/components/Logo/Logo';
import Skeleton, { SkeletonRows } from '@/components/Skeleton/Skeleton';
import cls from './DashboardLayout.module.css';

/** The dashboard's frame while the login and the projects load, so the page never starts blank */
export default function DashboardSkeleton() {
    return (
        <div className={cls.shell} aria-busy="true">
            <div className={cls.nav}>
                <div className={cls.brand}>
                    <span className={cls.logo}>
                        <LogoMark size={24} />
                        <span>FakePay</span>
                    </span>
                    <span className={cls.demo}>Demo</span>
                    <span className={cls.burger} aria-hidden="true">
                        <Icon name="menu" size={20} />
                    </span>
                </div>
                <div className={cls.collapse}>
                    <Skeleton height={52} />
                </div>
                <div className={cls.collapse}>
                    <Skeleton height={40} />
                </div>
            </div>
            <main className={cls.main}>
                <Skeleton width={180} height={30} />
                <Skeleton width={280} />
                <SkeletonRows rows={8} label="Loading the dashboard…" />
            </main>
        </div>
    );
}
