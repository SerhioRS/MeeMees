import {IUser, ICreateUser} from '../interfaces/user.interface';
import axios from 'axios';

export class UserService {
    private userApi: string;
    constructor() {
        this.userApi = process.env.USER_SERVICE_URL ? `${process.env.USER_SERVICE_URL}/users` : 'http://user-service:3001/users';
    }

    public async createUser(userData: ICreateUser): Promise<IUser> {
        const newUser = await axios.post(this.userApi, userData)
            .then((result)=>{return result.data})
            .catch((ex)=>{
                console.log('error:\n>> ', ex.message);
            });
        return newUser
    }

    public async getUserBalance(telegramId: number){
        const balance = await axios.get(`${this.userApi}/${telegramId}/balance`)
            .then((res) => { return res.data })
            .catch((ex) => {
                return { freeQuota: 0, paidQuota: 0 };
            })

        return balance;
    }

    public async addReferral(telegramId: number, referredUserId?: number): Promise<void> {
        try {
            await axios.post(`${this.userApi}/${telegramId}/referral`, { referredUserId });
        } catch (error) {
            console.log('Error adding referral:', error);
        }
    }

    public async addFreeQuota(telegramId: number, amount: number = 1): Promise<void> {
        try {
            await axios.post(`${this.userApi}/${telegramId}/quota/free/add`, { amount });
        } catch (error) {
            console.log('Error adding free quota:', error);
        }
    }

    public async getUser(telegramId: number) {
        try {
            const res = await axios.get(`${this.userApi}/${telegramId}`);
            return res.data;
        } catch (e) {
            return null;
        }
    }

  public async setReferrerAndUtm(
    telegramId: number,
    referrerId?: number,
    utm?: { source?: string; medium?: string; campaign?: string; content?: string; term?: string }
  ) {
    try {
      await axios.put(`${this.userApi}/${telegramId}/referrer`, { referrerId, utm });
    } catch (e) {
      // ignore
    }
  }
}