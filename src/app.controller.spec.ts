import { AppController } from './app.controller';

describe('AppController', () => {
  let appController: AppController;

  beforeEach(() => {
    appController = new AppController();
  });

  describe('getStatus', () => {
    it('should return the API status', () => {
      expect(appController.getStatus()).toEqual({
        name: 'Project Manager API',
        status: 'ok',
      });
    });
  });
});
