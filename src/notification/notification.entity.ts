import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
} from 'typeorm';

@Entity('NOTIFICATIONS')
export class Notification {
  @PrimaryGeneratedColumn()
  ID: number;

  @Column({ name: 'USER_ID', type: 'int' })
  userId: number;

  @Column({ name: 'MESSAGE', type: 'varchar', length: 1000 })
  message: string;

  @Column({ name: 'IS_READ', type: 'int', default: 0 })
  isRead: number;
  @Column({
  name: 'EMAIL',
  type: 'varchar',
  length: 320,
  nullable: true,
})
email: string | null;

  @CreateDateColumn({ name: 'CREATED_AT', type: 'timestamp' })
  createdAt: Date;
}
